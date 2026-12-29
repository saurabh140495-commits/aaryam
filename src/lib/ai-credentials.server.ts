// Encrypted Cloudflare credentials editable from Admin. Values are AES-GCM encrypted with
// AI_CREDENTIALS_KEY, stored in public.ai_credentials (service role only), and never returned to the browser.
// A saved value overrides the matching environment secret.

export const CRED_NAMES = ["CF_ACCOUNT_ID", "CF_GATEWAY_ID", "CF_API_TOKEN", "CF_AIG_TOKEN", "CF_CUSTOM_PROVIDER_KEY"] as const;
export type CredName = (typeof CRED_NAMES)[number];
export type Creds = Partial<Record<CredName, string>>;

const enc = new TextEncoder();
const b64 = (u: Uint8Array) => {
  let s = "";
  for (const c of u) s += String.fromCharCode(c);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function key() {
  const raw = process.env["AI_CREDENTIALS_KEY"];
  if (!raw) throw new Error("Encryption key missing");
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(raw));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as { from: (t: string) => any };
}

function hintFor(name: CredName, v: string) {
  if (name === "CF_ACCOUNT_ID" || name === "CF_GATEWAY_ID") return v.length > 8 ? `${v.slice(0, 4)}…${v.slice(-4)}` : v;
  return `…${v.slice(-4)}`;
}

export async function saveCred(name: CredName, value: string, userId: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), enc.encode(value)));
  const { error } = await (await admin())
    .from("ai_credentials")
    .upsert({ name, ciphertext: b64(ct), iv: b64(iv), hint: hintFor(name, value), updated_by: userId, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export async function clearCred(name: CredName) {
  const { error } = await (await admin()).from("ai_credentials").delete().eq("name", name);
  if (error) throw new Error(error.message);
}

/** Saved (decrypted) values merged over environment secrets. Server-only. */
export async function loadCreds(): Promise<Creds> {
  const out: Creds = {};
  for (const n of CRED_NAMES) {
    const v = process.env[n];
    if (v && !(n === "CF_AIG_TOKEN" && v.toLowerCase() === "none")) out[n] = v;
  }
  try {
    const { data } = await (await admin()).from("ai_credentials").select("name, ciphertext, iv");
    const k = await key();
    for (const r of (data ?? []) as { name: CredName; ciphertext: string; iv: string }[]) {
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(r.iv) }, k, unb64(r.ciphertext));
      const v = new TextDecoder().decode(pt);
      if (v.toLowerCase() === "none") delete out[r.name];
      else out[r.name] = v;
    }
  } catch (e) {
    console.error("ai credentials load", e instanceof Error ? e.message : e);
  }
  return out;
}

/** Safe status for Admin: where each value comes from and a masked hint. Never the value. */
export async function credStatus() {
  const { data } = await (await admin()).from("ai_credentials").select("name, hint, updated_at");
  const saved = new Map(((data ?? []) as { name: CredName; hint: string; updated_at: string }[]).map((r) => [r.name, r]));
  return CRED_NAMES.map((n) => {
    const s = saved.get(n);
    const env = process.env[n];
    const envSet = !!env && !(n === "CF_AIG_TOKEN" && env.toLowerCase() === "none");
    return { name: n, source: s ? "admin" : envSet ? "secret" : "none", hint: s?.hint ?? "", updated_at: s?.updated_at ?? null };
  });
}
