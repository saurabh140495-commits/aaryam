import { apiRequest } from "@/lib/account.functions";

const MAX_BYTES = 8 * 1024 * 1024;

type TranscribeInput = {
  audioBase64: string;
  mime: string;
  hint: string;
};

/** Transcribe a chant attempt (audio is not stored). Signed-in only. */
export async function transcribeChant(
  input: TranscribeInput | { data: TranscribeInput }
) {
  const payload = (input as any)?.data ?? input;
  if (
    !payload?.audioBase64 ||
    payload.audioBase64.length > (MAX_BYTES * 4) / 3
  ) {
    throw new Error("Recording too large");
  }
  return apiRequest<{ transcript: string | null; error: string | null }>(
    "/api/ai/transcribe",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export type SessionInput = {
  chant_slug: string;
  chant_title: string;
  overall: number;
  pronunciation: number;
  rhythm: number;
  svara: number;
  svara_method: string;
  duration_s: number;
  errors: {
    category: string;
    issue: string;
    severity: string;
    message: string;
  }[];
  fallbackTips: string[];
  elder: boolean;
};

/** Turn the structured mistakes into coaching (AI never changes the scores), then save. */
export async function coachAndSaveSession(
  input: SessionInput | { data: SessionInput }
) {
  const payload = (input as any)?.data ?? input;
  if (!payload?.chant_slug) throw new Error("chant_slug required");

  return apiRequest<{ tips: string[]; saved: boolean }>("/api/ai/coach", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      errors: (payload.errors || []).slice(0, 12),
    }),
  });
}

export async function getMyPracticeSessions(
  input: { chant_slug: string } | { data: { chant_slug: string } }
) {
  const payload = (input as any)?.data ?? input;
  const qs = payload?.chant_slug
    ? `?chant_slug=${encodeURIComponent(payload.chant_slug)}`
    : "";
  return apiRequest<
    {
      id: string;
      overall: number;
      pronunciation: number;
      rhythm: number;
      svara: number;
      svara_method: string;
      tips: string[];
      created_at: string;
    }[]
  >(`/api/practice/history${qs}`, { method: "GET" });
}

export type PracticeStats = {
  currentStreak: number;
  longestStreak: number;
  todayCompleted: boolean;
  cycleProgress: number;
  totalDays: number;
  todayStr: string;
  totalChants: number;
  chantCounters: Record<string, { total: number; today: number }>;
};

function getLocalStatsKey(): string {
  if (typeof window === "undefined") return "";
  const uid = window.localStorage.getItem("aaryam_user_id") || "guest";
  return `aaryam_sadhana_stats_${uid}`;
}

export function getLocalPracticeStats(): PracticeStats {
  const defaultStats: PracticeStats = {
    currentStreak: 0,
    longestStreak: 0,
    todayCompleted: false,
    cycleProgress: 0,
    totalDays: 21,
    todayStr: new Date().toISOString().split("T")[0],
    totalChants: 0,
    chantCounters: {},
  };
  if (typeof window === "undefined") return defaultStats;
  try {
    const raw = window.localStorage.getItem(getLocalStatsKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaultStats, ...parsed };
    }
  } catch {}
  return defaultStats;
}

export function saveLocalPracticeStats(stats: PracticeStats) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getLocalStatsKey(), JSON.stringify(stats));
  } catch {}
}

export async function getPracticeStats(): Promise<PracticeStats> {
  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem("aaryam_token")
      : null;
  if (!token) {
    return getLocalPracticeStats();
  }
  try {
    const data = await apiRequest<PracticeStats>("/api/practice/stats", {
      method: "GET",
      requireAuth: false,
    });
    saveLocalPracticeStats(data);
    return data;
  } catch {
    return getLocalPracticeStats();
  }
}

export async function recordChantCount(input: {
  chant_id: string;
  count_delta?: number;
  round_completed?: boolean;
}): Promise<PracticeStats> {
  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem("aaryam_token")
      : null;
  const countDelta = input.count_delta || 1;
  const todayStr = new Date().toISOString().split("T")[0];

  // Optimistic local update
  const local = getLocalPracticeStats();
  const chantId = input.chant_id;
  const currentChant = local.chantCounters[chantId] || { total: 0, today: 0 };
  const newTotal = currentChant.total + countDelta;
  const newToday = currentChant.today + countDelta;
  const updatedChantCounters = {
    ...local.chantCounters,
    [chantId]: { total: newTotal, today: newToday },
  };

  const newTotalChants = local.totalChants + countDelta;
  const currentStreak = local.todayCompleted
    ? local.currentStreak
    : Math.max(1, local.currentStreak + 1);
  const cycleProgress =
    (currentStreak % 21) === 0 && currentStreak > 0
      ? 21
      : currentStreak % 21;

  const updatedStats: PracticeStats = {
    ...local,
    todayCompleted: true,
    currentStreak,
    longestStreak: Math.max(local.longestStreak, currentStreak),
    cycleProgress,
    totalChants: newTotalChants,
    chantCounters: updatedChantCounters,
    todayStr,
  };
  saveLocalPracticeStats(updatedStats);

  if (!token) {
    return updatedStats;
  }

  try {
    const serverData = await apiRequest<PracticeStats>(
      "/api/practice/counter",
      {
        method: "POST",
        body: JSON.stringify(input),
        requireAuth: false,
      }
    );
    saveLocalPracticeStats(serverData);
    return serverData;
  } catch {
    return updatedStats;
  }
}
