import { apiRequest } from "@/lib/account.functions";

export type AiSettingsPayload = {
  provider: string;
  stt_model: string;
  coach_model: string;
  fallback: string;
};

export async function getAiSettings() {
  return apiRequest<{
    settings: AiSettingsPayload;
    creds: {
      name: string;
      source: string;
      hint: string;
      updated_at: string | null;
    }[];
  }>("/api/ai/settings", { method: "GET" });
}

export async function saveAiCredentials(
  input:
    | { values: Record<string, string>; clear: string[] }
    | { data: { values: Record<string, string>; clear: string[] } }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest<{
    ok: boolean;
    status: {
      name: string;
      source: string;
      hint: string;
      updated_at: string | null;
    }[];
  }>("/api/ai/credentials", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function saveAiSettings(
  input: AiSettingsPayload | { data: AiSettingsPayload }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest<{ ok: boolean }>("/api/ai/settings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function testAiConnection(
  input: AiSettingsPayload | { data: AiSettingsPayload }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest<{
    stt: {
      ok: boolean;
      provider: string;
      model: string;
      ms: number;
      error: string | null;
      text: string;
    };
    coach: {
      ok: boolean;
      provider: string;
      model: string;
      ms: number;
      error: string | null;
      text: string;
    };
  }>("/api/ai/test", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAiUsage() {
  return apiRequest<
    Record<string, { today: number; month: number; failed: number }>
  >("/api/ai/usage", { method: "GET" });
}
