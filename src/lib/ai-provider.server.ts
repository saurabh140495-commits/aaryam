// Server-only AI provider layer: Cloudflare AI Gateway (default), Lovable AI, or off.
// Admin settings live in public.ai_settings; secrets come from env.

const LOVABLE = "https://ai.gateway.lovable.dev";

export type AiSettings = {
  provider: "cloudflare" | "lovable" | "off";
  stt_model: string;
  coach_model: string;
  fallback: "lovable" | "rules";
  creds?: Creds;
};

export const DEFAULT_SETTINGS: AiSettings = {
  provider: "cloudflare",
  stt_model: "@cf/openai/whisper-large-v3-turbo",
  coach_model: "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  fallback: "rules",
};

export type AiResult<T> = { value: T | null; provider: string; model: string; ok: boolean; ms: number; error: string | null };

import type { Creds } from "./ai-credentials.server";


function cfBase(C: Creds) {
  const a = C.CF_ACCOUNT_ID;
  const g = C.CF_GATEWAY_ID;
  if (!a || !g) return null;
  return `https://gateway.ai.cloudflare.com/v1/${a}/${g}`;
}

function cfHeaders(C: Creds, model: string, json = true): Record<string, string> {
  const h: Record<string, string> = {};
  if (json) h["Content-Type"] = "application/json";
  const custom = model.startsWith("custom-");
  const key = custom ? C.CF_CUSTOM_PROVIDER_KEY : C.CF_API_TOKEN;
  if (key) h["Authorization"] = `Bearer ${key}`;
  if (C.CF_AIG_TOKEN) h["cf-aig-authorization"] = `Bearer ${C.CF_AIG_TOKEN}`;
  return h;
}

function statusError(s: number) {
  return s === 402 ? "credits" : s === 429 ? "busy" : s === 401 || s === 403 ? "auth" : "failed";
}

async function cfError(res: Response) {
  const body = await res.text().catch(() => "");
  let msg = body.slice(0, 300);
  try {
    const j = JSON.parse(body);
    msg = j?.error?.[0]?.message ?? j?.errors?.[0]?.message ?? j?.error?.message ?? j?.message ?? msg;
  } catch {
    /* keep text */
  }
  console.error("cloudflare ai", res.status, msg);
  return `${statusError(res.status)}: ${msg}`;
}

// ---------- transcription ----------

async function cfTranscribe(C: Creds, bytes: Uint8Array, type: string, ext: string, hint: string, model: string): Promise<string | null | { err: string }> {
  const base = cfBase(C);
  if (!base) return { err: "not_configured" };
  if (model.startsWith("custom-")) {
    const slash = model.indexOf("/");
    const slug = model.slice(0, slash);
    const name = model.slice(slash + 1);
    const form = new FormData();
    form.append("model", name);
    form.append("file", new File([bytes as Uint8Array<ArrayBuffer>], `chant.${ext}`, { type }), `chant.${ext}`);
    form.append("prompt", hint);
    const res = await fetch(`${base}/${slug}/v1/audio/transcriptions`, { method: "POST", headers: cfHeaders(C, model, false), body: form });
    if (!res.ok) return { err: await cfError(res) };
    const j = (await res.json()) as { text?: string };
    return j.text?.trim() || null;
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  // Workers AI models route through AI Gateway via the REST API + cf-aig-gateway-id header.
  const cfModel = model.replace(/^workers-ai\//, "");
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${C.CF_ACCOUNT_ID}/ai/run/${cfModel}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${C.CF_API_TOKEN ?? ""}`,
      "cf-aig-gateway-id": C.CF_GATEWAY_ID ?? "",
    },
    body: JSON.stringify({ audio: btoa(bin), initial_prompt: hint }),
  });
  if (!res.ok) return { err: await cfError(res) };
  const j = (await res.json()) as { result?: { text?: string }; text?: string };
  return (j.result?.text ?? j.text ?? "").trim() || null;
}

async function readSse(res: Response, deltaType: string, doneType: string, doneField: string) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  let done: string | null = null;
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      let ev: { type?: string; delta?: unknown; [k: string]: unknown };
      try {
        ev = JSON.parse(payload);
      } catch {
        continue;
      }
      if (ev.type === "error" || ev.type === "response.failed") throw new Error("AI request failed");
      if (ev.type === deltaType && typeof ev.delta === "string") text += ev.delta;
      if (ev.type === doneType && typeof ev[doneField] === "string") done = ev[doneField] as string;
    }
  }
  return done ?? text;
}

async function lovableTranscribe(bytes: Uint8Array, type: string, ext: string, hint: string): Promise<string | null | { err: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { err: "not_configured" };
  const form = new FormData();
  form.append("model", "openai/gpt-transcribe");
  form.append("file", new File([bytes as Uint8Array<ArrayBuffer>], `chant.${ext}`, { type }), `chant.${ext}`);
  form.append("response_format", "json");
  form.append("stream", "true");
  form.append("prompt", hint);
  const res = await fetch(`${LOVABLE}/v1/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "X-Lovable-AIG-SDK": "fetch" },
    body: form,
  });
  if (!res.ok) return { err: statusError(res.status) };
  return (await readSse(res, "transcript.text.delta", "transcript.text.done", "text")).trim() || null;
}

export async function transcribe(settings: AiSettings, audioBase64: string, mime: string, hintText: string): Promise<AiResult<string>> {
  const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
  const type = mime.startsWith("audio/") ? mime.split(";")[0]! : "audio/webm";
  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  const hint = `A Sanskrit mantra being chanted, in IAST transliteration: ${hintText.slice(0, 600)}`;
  const attempts: ("cloudflare" | "lovable")[] = [];
  if (settings.provider === "cloudflare") {
    attempts.push("cloudflare");
    if (settings.fallback === "lovable") attempts.push("lovable");
  } else if (settings.provider === "lovable") attempts.push("lovable");
  let last: AiResult<string> = { value: null, provider: "off", model: "", ok: false, ms: 0, error: "off" };
  for (const p of attempts) {
    const t0 = Date.now();
    const model = p === "cloudflare" ? settings.stt_model : "openai/gpt-transcribe";
    try {
      const out = p === "cloudflare" ? await cfTranscribe(settings.creds ?? {}, bytes, type, ext, hint, model) : await lovableTranscribe(bytes, type, ext, hint);
      if (out && typeof out === "object") last = { value: null, provider: p, model, ok: false, ms: Date.now() - t0, error: out.err };
      else return { value: out, provider: p, model, ok: true, ms: Date.now() - t0, error: null };
    } catch (e) {
      last = { value: null, provider: p, model, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : "failed" };
    }
  }
  return last;
}

// ---------- coaching ----------

const COACH_SYSTEM =
  'You are a gentle Vedic chanting teacher at the Aaryam Foundation. Given measured scores and a list of detected mistakes, write coaching tips. Never invent mistakes or mention numbers other than those given. Use IAST for Sanskrit. Warm, specific, practical. Reply ONLY with JSON: {"tips": ["..."]}';

function parseTips(s: string): string[] | null {
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as { tips?: unknown };
    return Array.isArray(j.tips) ? j.tips.filter((t): t is string => typeof t === "string" && t.trim().length > 0) : null;
  } catch {
    return null;
  }
}

async function cfCoach(C: Creds, model: string, input: string): Promise<string[] | null | { err: string }> {
  const base = cfBase(C);
  if (!base) return { err: "not_configured" };
  const res = await fetch(`${base}/compat/chat/completions`, {
    method: "POST",
    headers: cfHeaders(C, model),
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: COACH_SYSTEM },
        { role: "user", content: input },
      ],
    }),
  });
  if (!res.ok) return { err: await cfError(res) };
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return parseTips(j.choices?.[0]?.message?.content ?? "");
}

async function lovableCoach(input: string): Promise<string[] | null | { err: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { err: "not_configured" };
  const res = await fetch(`${LOVABLE}/v1/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      stream: true,
      store: false,
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
      instructions: COACH_SYSTEM,
      input,
      text: {
        format: {
          type: "json_schema",
          name: "coaching",
          strict: true,
          schema: {
            type: "object",
            properties: { tips: { type: "array", items: { type: "string" } } },
            required: ["tips"],
            additionalProperties: false,
          },
        },
      },
    }),
  });
  if (!res.ok) return { err: statusError(res.status) };
  return parseTips(await readSse(res, "response.output_text.delta", "response.output_text.done", "text"));
}

export async function coach(settings: AiSettings, input: string): Promise<AiResult<string[]>> {
  const attempts: ("cloudflare" | "lovable")[] = [];
  if (settings.provider === "cloudflare") {
    attempts.push("cloudflare");
    if (settings.fallback === "lovable") attempts.push("lovable");
  } else if (settings.provider === "lovable") attempts.push("lovable");
  let last: AiResult<string[]> = { value: null, provider: "off", model: "", ok: false, ms: 0, error: "off" };
  for (const p of attempts) {
    const t0 = Date.now();
    const model = p === "cloudflare" ? settings.coach_model : "openai/gpt-6-astra";
    try {
      const out = p === "cloudflare" ? await cfCoach(settings.creds ?? {}, model, input) : await lovableCoach(input);
      if (out && !Array.isArray(out)) last = { value: null, provider: p, model, ok: false, ms: Date.now() - t0, error: out.err };
      else if (out?.length) return { value: out, provider: p, model, ok: true, ms: Date.now() - t0, error: null };
      else last = { value: null, provider: p, model, ok: false, ms: Date.now() - t0, error: "empty reply" };
    } catch (e) {
      last = { value: null, provider: p, model, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : "failed" };
    }
  }
  return last;
}

export async function loadSettings(db: { from: (t: string) => any }): Promise<AiSettings> {
  const { data } = await db.from("ai_settings").select("provider, stt_model, coach_model, fallback").eq("id", 1).maybeSingle();
  const { loadCreds } = await import("./ai-credentials.server");
  return { ...DEFAULT_SETTINGS, ...(data ?? {}), creds: await loadCreds() } as AiSettings;
}

export async function logUsage(db: { from: (t: string) => any }, userId: string, kind: string, r: AiResult<unknown>) {
  if (r.provider === "off") return;
  await db.from("ai_usage").insert({ user_id: userId, kind, provider: r.provider, model: r.model, ok: r.ok, ms: r.ms });
}
