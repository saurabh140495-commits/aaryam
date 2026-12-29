import { API_URL, apiRequest } from "@/lib/account.functions";

/** Tables the content desk may edit. Anything else is rejected outright. */
export const EDITABLE_TABLES = [
  "panchang_days",
  "rituals",
  "chants",
  "festivals",
  "live_events",
  "donation_classes",
  "donation_drives",
  "payment_settings",
] as const;

export type EditableTable = (typeof EDITABLE_TABLES)[number];

/** Everything the CMS lists, including unpublished drafts. */
export async function getAdminData() {
  return apiRequest<{
    rows: Record<string, any[]>;
    members: any[];
    memberRoles: any[];
    donations: any[];
    signups: any[];
    invitations?: any[];
  }>("/api/admin/data", { method: "GET" });
}

export async function adminUpsert(
  input:
    | { table: string; values: Record<string, unknown> }
    | { data: { table: string; values: Record<string, unknown> } }
) {
  const payload = (input as any)?.data ?? input;
  if (!EDITABLE_TABLES.includes(payload.table as EditableTable)) {
    throw new Error(`Table ${payload.table} is not editable`);
  }
  return apiRequest("/api/admin/upsert", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminDelete(
  input:
    | { table: string; id: string | number }
    | { data: { table: string; id: string | number } }
) {
  const payload = (input as any)?.data ?? input;
  if (!EDITABLE_TABLES.includes(payload.table as EditableTable)) {
    throw new Error(`Table ${payload.table} is not editable`);
  }
  return apiRequest("/api/admin/delete", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Grant or revoke a role for a member. */
export async function adminSetRole(
  input:
    | { user_id: string; role: "admin" | "editor" | "member"; grant: boolean }
    | {
        data: {
          user_id: string;
          role: "admin" | "editor" | "member";
          grant: boolean;
        };
      }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest("/api/admin/role", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Confirm or reject a UPI pledge and keep the drive's raised total in step. */
export async function adminSetDonationStatus(
  input:
    | {
        id: string;
        status: "pending" | "awaiting_verification" | "received" | "rejected";
      }
    | {
        data: {
          id: string;
          status: "pending" | "awaiting_verification" | "received" | "rejected";
        };
      }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest("/api/admin/donation-status", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Personalised birthday blessing written by the admin for one member. */
export async function adminSetBirthdayMessage(
  input:
    | { user_id: string; message: string }
    | { data: { user_id: string; message: string } }
) {
  const payload = (input as any)?.data ?? input;
  return apiRequest("/api/admin/birthday-message", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Send an email invitation for a new member to join the Aaryam app. */
export async function adminInviteMember(input: {
  email: string;
  message?: string;
  appUrl?: string;
}) {
  return apiRequest<{
    id: string;
    email: string;
    appUrl: string;
    emailSent: boolean;
    hasEmailProvider?: boolean;
    providerMessage?: string;
    mailtoUrl: string;
    inviteText: string;
    message: string;
  }>("/api/admin/invite-member", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Delete or revoke a pending invitation. */
export async function adminDeleteInvitation(input: { id: string }) {
  return apiRequest<{ deleted: boolean }>("/api/admin/invite-member", {
    method: "DELETE",
    body: JSON.stringify(input),
  });
}

export interface EmailSettingsData {
  provider: "resend" | "brevo";
  sender_email: string;
  sender_name: string;
  has_api_key: boolean;
  api_key_preview: string;
  key_source: "database" | "environment" | "none";
  updated_at?: string | null;
}

/** Get transactional email settings and provider status. */
export async function getEmailSettings() {
  return apiRequest<EmailSettingsData>("/api/admin/email-settings", {
    method: "GET",
  });
}

/** Update transactional email settings and API key. */
export async function saveEmailSettings(input: {
  provider: "resend" | "brevo";
  api_key?: string;
  sender_email: string;
  sender_name: string;
}) {
  return apiRequest<{
    success: boolean;
    message: string;
    provider: string;
    sender_email: string;
    sender_name: string;
  }>("/api/admin/email-settings", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Send a test email to verify credentials and provider connection. */
export async function sendTestEmail(input: { to_email?: string }) {
  return apiRequest<{
    sent: boolean;
    recipient: string;
    provider: string;
    message: string;
  }>("/api/admin/test-email", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Upload an audio file to Cloudflare KV storage. */
export async function uploadAudioFile(file: File, category = "audio") {
  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem("aaryam_token")
      : null;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("name", file.name);
  formData.append("category", category);

  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}/api/admin/upload-audio`, {
    method: "POST",
    headers,
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || data.error || "Failed to upload audio file");
  }
  return data.data as {
    id: string;
    url: string;
    filename: string;
    contentType: string;
    size: number;
  };
}

/** List all uploaded media files. */
export async function getMediaFiles() {
  return apiRequest<
    {
      id: string;
      filename: string;
      content_type: string;
      size_bytes: number;
      category: string;
      url: string;
      created_at: string;
    }[]
  >("/api/admin/media", { method: "GET" });
}

/** Delete an uploaded media file from Cloudflare KV and DB. */
export async function deleteMediaFile(id: string) {
  return apiRequest<{ deleted: boolean }>("/api/admin/media", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}
