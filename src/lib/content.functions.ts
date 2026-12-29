import { API_URL } from "@/lib/account.functions";

const EMPTY_CONTENT = {
  panchang: [] as any[],
  rituals: [] as any[],
  chants: [] as any[],
  festivals: [] as any[],
  liveEvents: [] as any[],
  donationClasses: [] as any[],
  donationDrives: [] as any[],
  payment: null as any | null,
};

/**
 * Everything the public app renders, in one round trip from aaryam-api:
 * Panchang, rituals, chants, parvas, live events, dāna classes/drives and the UPI details.
 */
export async function getPublicContent() {
  try {
    const cfApi = (globalThis as any).__CF_ENV?.API;
    const res: Response =
      typeof window === "undefined" && cfApi && typeof cfApi.fetch === "function"
        ? await cfApi.fetch("https://aaryam-api.internal/api/content", {
            method: "GET",
            headers: { Accept: "application/json" },
          })
        : await fetch(`${API_URL}/api/content`, {
            method: "GET",
            headers: { Accept: "application/json" },
          });

    if (!res.ok) {
      return EMPTY_CONTENT;
    }

    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        panchang?: any[];
        rituals?: any[];
        chants?: any[];
        festivals?: any[];
        liveEvents?: any[];
        donationClasses?: any[];
        donationDrives?: any[];
        payment?: any | null;
      };
    };

    const d = json.data ?? (json as any);

    return {
      panchang: d?.panchang ?? [],
      rituals: d?.rituals ?? [],
      chants: d?.chants ?? [],
      festivals: d?.festivals ?? [],
      liveEvents: d?.liveEvents ?? [],
      donationClasses: d?.donationClasses ?? [],
      donationDrives: d?.donationDrives ?? [],
      payment: d?.payment ?? null,
    };
  } catch (err) {
    console.warn("getPublicContent fallback:", err);
    return EMPTY_CONTENT;
  }
}

export type PublicContent = Awaited<ReturnType<typeof getPublicContent>>;
