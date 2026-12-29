import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getAiSettings, getAiUsage, saveAiCredentials, saveAiSettings, testAiConnection } from "@/lib/ai-admin.functions";

type S = { provider: string; stt_model: string; coach_model: string; fallback: string };
type T = Awaited<ReturnType<typeof testAiConnection>>;

const field = "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

export function AiSettingsPanel() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ai-settings"], queryFn: () => getAiSettings() });
  const usage = useQuery({ queryKey: ["ai-usage"], queryFn: () => getAiUsage() });
  const [s, setS] = useState<S | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [test, setTest] = useState<T | null>(null);
  useEffect(() => {
    if (q.data && !s) setS(q.data.settings);
  }, [q.data, s]);

  if (q.isLoading || !s) return <p className="text-sm text-muted-foreground">Loading AI settings…</p>;
  if (q.error) return <p className="text-sm text-destructive">{(q.error as Error).message}</p>;
  const creds = q.data!.creds;

  async function save() {
    setBusy("save");
    try {
      await saveAiSettings({ data: s! });
      toast.success("AI settings saved");
      void qc.invalidateQueries({ queryKey: ["ai-settings"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(null);
    }
  }
  async function runTest() {
    setBusy("test");
    setTest(null);
    try {
      setTest(await testAiConnection({ data: s! }));
      void qc.invalidateQueries({ queryKey: ["ai-usage"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Test failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">Chant feedback AI</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose who transcribes chants and writes coaching. Scores never come from AI. Only signed-in members use AI.
        </p>

        <label className="mt-4 block text-sm font-medium">
          Provider
          <select className={field} value={s.provider} onChange={(e) => setS({ ...s, provider: e.target.value })}>
            <option value="cloudflare">Cloudflare AI Gateway</option>
            <option value="off">Off (rule-based tips only)</option>
          </select>
        </label>
        <label className="mt-3 block text-sm font-medium">
          Speech-to-text model
          <input className={field} value={s.stt_model} onChange={(e) => setS({ ...s, stt_model: e.target.value })} />
          <span className="text-xs text-muted-foreground">Workers AI: @cf/openai/whisper-large-v3-turbo · Custom: custom-my-stt/whisper-1</span>
        </label>
        <label className="mt-3 block text-sm font-medium">
          Coaching model
          <input className={field} value={s.coach_model} onChange={(e) => setS({ ...s, coach_model: e.target.value })} />
          <span className="text-xs text-muted-foreground">Workers AI: workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast · Custom: custom-my-llm/qwen2.5-7b</span>
        </label>
        <label className="mt-3 block text-sm font-medium">
          If Cloudflare fails
          <select className={field} value={s.fallback} onChange={(e) => setS({ ...s, fallback: e.target.value })}>
            <option value="rules">Use free rule-based tips</option>
          </select>
        </label>

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={save} disabled={!!busy} className="surface-ember flex-1 rounded-2xl py-3 text-sm font-semibold">
            {busy === "save" ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={runTest} disabled={!!busy} className="flex-1 rounded-2xl border border-border bg-card py-3 text-sm font-semibold">
            {busy === "test" ? "Testing…" : "Test connection"}
          </button>
        </div>

        {test && (
          <div className="mt-4 space-y-2 text-sm">
            {(["stt", "coach"] as const).map((k) => (
              <div key={k} className="rounded-2xl border border-border p-3">
                <p className="font-medium">
                  {k === "stt" ? "Speech-to-text" : "Coaching"}: {test[k].ok ? "✓ working" : "✗ failed"}
                  <span className="text-muted-foreground"> · {test[k].provider} · {test[k].model} · {test[k].ms} ms</span>
                </p>
                <p className="mt-1 break-words text-muted-foreground">{test[k].ok ? test[k].text : test[k].error}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <CloudflareKeys creds={creds} />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h3 className="font-semibold">Usage this month</h3>
        {usage.data && Object.keys(usage.data).length ? (
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr><th>Provider</th><th>Today</th><th>Month</th><th>Failed</th></tr>
            </thead>
            <tbody>
              {Object.entries(usage.data).map(([p, u]) => (
                <tr key={p}><td>{p}</td><td>{u.today}</td><td>{u.month}</td><td>{u.failed}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No AI calls yet this month.</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Cost details are in your Cloudflare dashboard.</p>
      </section>
    </div>
  );
}

const LABELS: Record<string, [string, string]> = {
  CF_ACCOUNT_ID: ["Account ID", "32 characters, from the Cloudflare dashboard sidebar"],
  CF_GATEWAY_ID: ["Gateway ID", "as shown in AI → AI Gateway, e.g. aaryam-chant"],
  CF_API_TOKEN: ["Workers AI API token", "needs Workers AI permission"],
  CF_AIG_TOKEN: ["Gateway auth token", "only if Authenticated Gateway is on"],
  CF_CUSTOM_PROVIDER_KEY: ["Custom provider key", "optional, for your own servers"],
};
const SECRET = new Set(["CF_API_TOKEN", "CF_AIG_TOKEN", "CF_CUSTOM_PROVIDER_KEY"]);

function CloudflareKeys({ creds }: { creds: { name: string; source: string; hint: string; updated_at: string | null }[] }) {
  const qc = useQueryClient();
  const [vals, setVals] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  async function submit(clear: string[] = []) {
    setBusy(true);
    try {
      await saveAiCredentials({ data: { values: clear.length ? {} : vals, clear } });
      setVals({});
      toast.success(clear.length ? "Removed" : "Cloudflare details saved securely");
      void qc.invalidateQueries({ queryKey: ["ai-settings"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }
  const dirty = Object.values(vals).some((v) => v.trim());
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <h3 className="font-semibold">Cloudflare details</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Values are encrypted and can never be viewed again — only replaced. Leave a box empty to keep what is saved.
      </p>
      <div className="mt-3 space-y-3">
        {creds.map((c) => (
          <label key={c.name} className="block text-sm font-medium">
            {LABELS[c.name]?.[0]}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {c.source === "admin" ? `saved here ${c.hint}` : c.source === "secret" ? "set in project secrets" : "not set"}
            </span>
            <div className="flex gap-2">
              <input
                type={SECRET.has(c.name) ? "password" : "text"}
                autoComplete="off"
                spellCheck={false}
                className={field}
                placeholder={LABELS[c.name]?.[1]}
                value={vals[c.name] ?? ""}
                onChange={(e) => setVals({ ...vals, [c.name]: e.target.value })}
              />
              {c.source === "admin" && (
                <button type="button" disabled={busy} onClick={() => submit([c.name])} className="mt-1 shrink-0 rounded-xl border border-border px-3 text-xs">
                  Remove
                </button>
              )}
            </div>
          </label>
        ))}
      </div>
      <button type="button" disabled={busy || !dirty} onClick={() => submit()} className="surface-ember mt-4 w-full rounded-2xl py-3 text-sm font-semibold disabled:opacity-50">
        {busy ? "Saving…" : "Save Cloudflare details"}
      </button>
      <p className="mt-2 text-xs text-muted-foreground">Saved values here take priority over project secrets. Press Test connection after saving.</p>
    </section>
  );
}
