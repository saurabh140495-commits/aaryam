export const API_URL =
  (typeof import.meta !== "undefined" &&
    (import.meta as any).env?.["VITE_API_URL"]) ||
  (typeof process !== "undefined" && process.env?.["VITE_API_URL"]) ||
  "https://api.aaryam.app";

export type ProfileInput = {
  full_name?: string | null;
  phone?: string | null;
  dob?: string | null;
  gender?: string | null;
  region?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
  place_label?: string | null;
  mode?: string;
  theme?: string;
  onboarded?: boolean;
};

type SignupInput = {
  event_key: string;
  event_title?: string;
  event_date?: string | null;
  kind?: string;
  notify?: boolean;
  attending?: boolean;
};

type DonationInput = {
  class_slug: string;
  drive_slug?: string | null;
  amount: number;
  donor_name?: string | null;
  donor_phone?: string | null;
  upi_reference?: string | null;
  note?: string | null;
};

type ApiError = {
  success?: boolean;
  message?: string;
  error?: string;
  data?: {
    message?: string;
    error?: string;
  };
};

export type RequestOptions = RequestInit & {
  requireAuth?: boolean;
};

export function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem("aaryam_token");
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem("aaryam_token");
  window.localStorage.removeItem("aaryam_user_id");
  window.localStorage.removeItem("aaryam_user_email");
}

function getApiErrorMessage(data: unknown, status: number): string {
  const errorData = data as ApiError | null;
  return (
    errorData?.message ||
    errorData?.error ||
    errorData?.data?.message ||
    errorData?.data?.error ||
    `API request failed with status ${status}`
  );
}

/**
 * Central Cloudflare API request helper.
 * Automatically unwraps `{ success: true, data: ... }` responses from aaryam-api.
 */
export async function apiRequest<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requireAuth = true, ...requestOptions } = options;
  const token = getAuthToken();

  if (requireAuth && !token) {
    throw new Error("User authentication required");
  }

  const headers = new Headers(requestOptions.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...requestOptions,
    headers,
  });

  let data: any = null;
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await response.text();
    } catch {
      data = null;
    }
  }

  if (response.status === 401) {
    clearAuthToken();
    throw new Error(getApiErrorMessage(data, response.status));
  }

  if (!response.ok) {
    throw new Error(getApiErrorMessage(data, response.status));
  }

  if (data && typeof data === "object" && "success" in data && "data" in data) {
    return data.data as T;
  }

  return data as T;
}

export async function getMyAccount() {
  return apiRequest("/api/profile");
}

export async function saveMyProfile(
  input: ProfileInput | { data: ProfileInput }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest("/api/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function saveSignup(
  input: SignupInput | { data: SignupInput }
) {
  const payload = (input as any)?.data ?? input;
  if (!payload?.event_key) {
    throw new Error("event_key is required");
  }

  return apiRequest("/api/events/signup", {
    method: "POST",
    body: JSON.stringify({
      event_key: payload.event_key,
      event_title: payload.event_title ?? "",
      event_date: payload.event_date ?? null,
      kind: payload.kind ?? "live",
      notify: payload.notify ?? true,
      attending: payload.attending ?? false,
    }),
  });
}

export async function removeSignup(
  input: { event_key: string } | { data: { event_key: string } }
) {
  const payload = (input as any)?.data ?? input;
  if (!payload?.event_key) {
    throw new Error("event_key is required");
  }

  return apiRequest("/api/events/signup", {
    method: "DELETE",
    body: JSON.stringify({
      event_key: payload.event_key,
    }),
  });
}

export async function createDonation(
  input: DonationInput | { data: DonationInput }
) {
  const payload = (input as any)?.data ?? input;
  if (!payload?.class_slug) {
    throw new Error("Choose a dāna class");
  }
  if (!(payload.amount > 0)) {
    throw new Error("Amount must be greater than zero");
  }

  return apiRequest("/api/donations", {
    method: "POST",
    body: JSON.stringify({
      class_slug: payload.class_slug,
      drive_slug: payload.drive_slug ?? null,
      amount: payload.amount,
      donor_name: payload.donor_name ?? null,
      donor_phone: payload.donor_phone ?? null,
      upi_reference: payload.upi_reference ?? null,
      note: payload.note ?? null,
    }),
  });
}

export async function claimFirstAdmin() {
  return apiRequest("/api/profile/claim-first-admin", {
    method: "POST",
  });
}
