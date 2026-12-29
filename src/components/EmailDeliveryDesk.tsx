import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Key,
  MailCheck,
  RefreshCw,
  Send,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import {
  getEmailSettings,
  saveEmailSettings,
  sendTestEmail,
} from "@/lib/admin.functions";

export function EmailDeliveryDesk() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["email-settings"],
    queryFn: getEmailSettings,
  });

  const settings = data?.data;
  const isConnected = Boolean(settings?.has_api_key);

  const [provider, setProvider] = useState<"resend" | "brevo">("resend");
  const [apiKey, setApiKey] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [testEmailAddress, setTestEmailAddress] = useState("");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (settings) {
      setProvider(settings.provider || "resend");
      setSenderEmail(
        settings.sender_email ||
          (settings.provider === "brevo"
            ? "info@aaryam.app"
            : "onboarding@resend.dev")
      );
      setSenderName(settings.sender_name || "Aaryam Foundation");
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveEmailSettings({
        provider,
        api_key: apiKey.trim() || undefined,
        sender_email: senderEmail.trim(),
        sender_name: senderName.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["email-settings"] });
      setApiKey("");
      setIsEditing(false);
      toast.success("Email configuration saved successfully!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save email settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    setTesting(true);
    try {
      const res = await sendTestEmail({
        to_email: testEmailAddress.trim() || undefined,
      });
      toast.success(
        res.data?.message ||
          "Test email delivered! Please check your inbox or spam folder."
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to dispatch test email."
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MailCheck className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Email Delivery Configuration
              </h2>
              {isLoading ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[0.65rem] font-medium text-muted-foreground">
                  Checking…
                </span>
              ) : isConnected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[0.7rem] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3" /> Connected (
                  {settings?.provider.toUpperCase()})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[0.7rem] font-semibold text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="size-3" /> API Key Required
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Automate background invitations and notifications via Resend or Brevo.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isConnected && !isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent"
            >
              <Settings2 className="size-3.5" /> Edit Settings
            </button>
          )}
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh status"
            className="grid size-8 place-items-center rounded-xl border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RefreshCw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Connected Summary when not editing */}
      {isConnected && !isEditing && (
        <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <span className="text-muted-foreground">Active Provider:</span>
              <p className="font-semibold uppercase text-foreground">
                {settings?.provider}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Sender From:</span>
              <p className="truncate font-semibold text-foreground">
                {settings?.sender_name} &lt;{settings?.sender_email}&gt;
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Key Status:</span>
              <p className="font-mono text-foreground">
                {settings?.api_key_preview || "••••••••"} (
                {settings?.key_source})
              </p>
            </div>
          </div>

          {/* Test email input */}
          <div className="mt-4 border-t border-emerald-500/20 pt-3">
            <label className="block font-semibold text-foreground">
              Verify Delivery (Send Test Email)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input
                type="email"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                placeholder="Enter email to receive test (or leave blank for admin)"
                className="min-w-[240px] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestEmail}
                disabled={testing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                <Send className="size-3.5 text-white" />
                {testing ? "Dispatching…" : "Send Test Email"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Form (shown when not connected or user clicked Edit) */}
      {(!isConnected || isEditing) && (
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="rounded-2xl border border-border bg-muted/30 p-3.5 text-xs">
            <p className="font-semibold text-foreground">
              Choose your transactional email provider:
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                  provider === "resend"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background"
                }`}
              >
                <input
                  type="radio"
                  name="provider"
                  value="resend"
                  checked={provider === "resend"}
                  onChange={() => {
                    setProvider("resend");
                    if (
                      !senderEmail ||
                      senderEmail === "info@aaryam.app"
                    ) {
                      setSenderEmail("onboarding@resend.dev");
                    }
                  }}
                  className="mt-0.5 text-primary"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    Resend
                    <a
                      href="https://resend.com/api-keys"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                    3,000 free emails/month. Use <code>onboarding@resend.dev</code>{" "}
                    for fast sandbox testing.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                  provider === "brevo"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background"
                }`}
              >
                <input
                  type="radio"
                  name="provider"
                  value="brevo"
                  checked={provider === "brevo"}
                  onChange={() => {
                    setProvider("brevo");
                    if (
                      !senderEmail ||
                      senderEmail === "onboarding@resend.dev"
                    ) {
                      setSenderEmail("info@aaryam.app");
                    }
                  }}
                  className="mt-0.5 text-primary"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    Brevo (Sendinblue)
                    <a
                      href="https://app.brevo.com/settings/keys/api"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                    300 free emails/day. Delivers to any email recipient immediately
                    without waiting for DNS.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Form fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="email-api-key"
                className="block text-xs font-semibold text-foreground"
              >
                {provider === "resend" ? "Resend API Key" : "Brevo API Key (SMTP & API)"}
              </label>
              <div className="relative mt-1">
                <Key className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="email-api-key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    settings?.has_api_key
                      ? `Leave blank to keep existing key (${settings.api_key_preview})`
                      : provider === "resend"
                      ? "re_1234567890abcdef..."
                      : "xkeysib-1234567890abcdef..."
                  }
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm font-mono text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[0.7rem] text-muted-foreground">
                {provider === "resend" ? (
                  <>
                    Create your free key at{" "}
                    <a
                      href="https://resend.com/api-keys"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      resend.com/api-keys
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Get your key from{" "}
                    <a
                      href="https://app.brevo.com/settings/keys/api"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      brevo.com/settings/keys/api
                    </a>
                    .
                  </>
                )}
              </p>
            </div>

            <div>
              <label
                htmlFor="sender-name"
                className="block text-xs font-semibold text-foreground"
              >
                Sender Name
              </label>
              <input
                id="sender-name"
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Aaryam Foundation"
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sender-email"
                className="block text-xs font-semibold text-foreground"
              >
                Sender Email Address
              </label>
              <input
                id="sender-email"
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder={
                  provider === "resend"
                    ? "onboarding@resend.dev"
                    : "info@aaryam.app"
                }
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
              <p className="mt-1 text-[0.7rem] text-muted-foreground">
                {provider === "resend" && (
                  <span>
                    Note: <code>onboarding@resend.dev</code> only sends to your
                    Resend signup email. To email any member, verify your custom domain in Resend.
                  </span>
                )}
                {provider === "brevo" && (
                  <span>
                    Brevo sends directly from your verified account sender.
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="surface-ember flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition-opacity disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Configuration"}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-accent"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

