import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Info,
  Lock,
  Mail,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ChantAudioDesk } from "@/components/ChantAudioDesk";
import { AiSettingsPanel } from "@/components/AiSettingsPanel";
import { AudioUploadField } from "@/components/AudioUploadField";
import { MediaLibraryDesk } from "@/components/MediaLibraryDesk";
import {
  adminDelete,
  adminDeleteInvitation,
  adminInviteMember,
  adminSetBirthdayMessage,
  adminSetDonationStatus,
  adminSetRole,
  adminUpsert,
  getAdminData,
} from "@/lib/admin.functions";
import { usePreferences } from "@/lib/preferences";
import { formatINR } from "@/lib/donation-data";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin CMS · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Role-gated content desk for Panchang days, rituals, chants, parvas, live events, dāna drives and members.",
      },
      { property: "og:title", content: "Admin CMS · Aaryam Foundation" },
      {
        property: "og:description",
        content: "Content desk for Panchang, rituals, chants, events and dāna. Admin access required.",
      },
    ],
  }),
  component: AdminPage,
});

type FieldKind = "text" | "textarea" | "number" | "boolean" | "date" | "json" | "audio";
type Field = { name: string; label: string; kind: FieldKind };

const f = (name: string, label: string, kind: FieldKind = "text"): Field => ({ name, label, kind });

/** Every editable collection, with the fields the desk fills in. */
const COLLECTIONS: {
  table: string;
  title: string;
  detail: string;
  labelField: string;
  subField?: string;
  fields: Field[];
  singleton?: boolean;
}[] = [
  {
    table: "panchang_days",
    title: "Panchang days",
    detail: "Tithi, Nakshatra, Muhurta windows and Gurudev's daily message",
    labelField: "date",
    subField: "tithi",
    fields: [
      f("date", "Date", "date"),
      f("tithi", "Tithi"),
      f("nakshatra", "Nakshatra"),
      f("navamsha", "Navamsha"),
      f("sunrise", "Sunrise (fallback — app computes per city)"),
      f("sunset", "Sunset"),
      f("auspicious_muhurta_start", "Muhurta from"),
      f("auspicious_muhurta_end", "Muhurta to"),
      f("rahu_kalam", "Rahu Kalam"),
      f("gurudev_daily_message", "Gurudev's message", "textarea"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "rituals",
    title: "Rituals",
    detail: "Procedure steps, samagri lists, audio and dos & don'ts",
    labelField: "title",
    subField: "category",
    fields: [
      f("slug", "Slug"),
      f("title", "Title"),
      f("category", "Category"),
      f("duration_minutes", "Duration (min)", "number"),
      f("overview", "Overview", "textarea"),
      f("procedure_steps", "Procedure steps (JSON array)", "json"),
      f("samagri_list", "Samagri (JSON array of item/qty)", "json"),
      f("audio_url", "Guided audio (Upload or Link)", "audio"),
      f("dos_and_donts", "Dos & don'ts", "textarea"),
      f("sort_order", "Order", "number"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "chants",
    title: "Chants",
    detail: "Sanskrit text, transliteration, reference audio and counts",
    labelField: "title",
    subField: "slug",
    fields: [
      f("slug", "Slug"),
      f("title", "Title"),
      f("text_sanskrit", "Sanskrit", "textarea"),
      f("text_transliterated", "Transliteration", "textarea"),
      f("meaning", "Meaning", "textarea"),
      f("recommended_count", "Recommended count", "number"),
      f("audio_kind", "Audio kind (file / youtube)"),
      f("audio_url", "Audio recitation (Upload or Link)", "audio"),
      f("reciter", "Reciter"),
      f("reference_audio_url", "Reference recording for svara scoring (Upload or Link)", "audio"),
      f("svara_marks", "Svara marks, one per syllable: U = udātta, A = anudātta, S = svarita (e.g. [\"A\",\"U\",\"S\"])", "json"),
      f("sort_order", "Order", "number"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "festivals",
    title: "Parvas & festivals",
    detail: "Calendar highlights with the Foundation activity people sign up for",
    labelField: "name",
    subField: "month_day",
    fields: [
      f("month_day", "Month-day (MM-DD)"),
      f("name", "Name"),
      f("kind", "Kind (major / vrata / observance)"),
      f("note", "Note", "textarea"),
      f("activity_title", "Activity title"),
      f("activity_time", "Activity time (HH:MM, venue clock)"),
      f("activity_timezone", "Venue time zone (e.g. Asia/Kolkata)"),
      f("activity_duration_minutes", "Activity duration (min)", "number"),
      f("activity_venue", "Venue"),
      f("activity_seva", "Seva"),
      f("activity_registration", "Registration open", "boolean"),
      f("activity_stream_url", "Stream URL"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "live_events",
    title: "Live events",
    detail: "Streamed satsangs and pujas members get alerts for",
    labelField: "title",
    subField: "date",
    fields: [
      f("slug", "Slug"),
      f("title", "Title"),
      f("speaker", "Speaker"),
      f("date", "Date", "date"),
      f("time", "Time (HH:MM, venue clock)"),
      f("timezone", "Venue time zone (e.g. Asia/Kolkata)"),
      f("duration_minutes", "Duration (min)", "number"),
      f("channel", "Channel"),
      f("stream_url", "Stream URL"),
      f("description", "Description", "textarea"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "donation_classes",
    title: "Dāna classes",
    detail: "Demarcated causes with suggested amounts and impact lines",
    labelField: "name",
    subField: "sanskrit",
    fields: [
      f("slug", "Slug"),
      f("name", "Name"),
      f("sanskrit", "Sanskrit name"),
      f("purpose", "Purpose", "textarea"),
      f("detail", "Detail", "textarea"),
      f("amounts", "Amounts (JSON array)", "json"),
      f("unit", "Unit"),
      f("impact", "Impact line", "textarea"),
      f("accent", "Accent (ember / gold / leaf / sky)"),
      f("sort_order", "Order", "number"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "donation_drives",
    title: "Dāna drives",
    detail: "Dated drives that appear on the calendar",
    labelField: "title",
    subField: "date",
    fields: [
      f("slug", "Slug"),
      f("class_slug", "Class slug"),
      f("title", "Title"),
      f("date", "Date", "date"),
      f("time", "Time (HH:MM, venue clock)"),
      f("timezone", "Venue time zone (e.g. Asia/Kolkata)"),
      f("venue", "Venue"),
      f("need", "Need"),
      f("target", "Target (₹)", "number"),
      f("raised", "Raised (₹)", "number"),
      f("volunteers", "Volunteers needed", "boolean"),
      f("published", "Published", "boolean"),
    ],
  },
  {
    table: "payment_settings",
    title: "UPI payment details",
    detail: "The UPI ID, payee name and QR shown on the Dāna page",
    labelField: "upi_id",
    singleton: true,
    fields: [
      f("upi_id", "UPI ID"),
      f("payee_name", "Payee name"),
      f("qr_image_url", "QR image URL"),
      f("instructions", "Instructions", "textarea"),
    ],
  },
];

type Tab = "content" | "dana" | "roles" | "people" | "ai";

function AdminPage() {
  const { isAdmin } = usePreferences();

  const data = useQuery({
    queryKey: ["admin-data"],
    queryFn: () => getAdminData(),
    enabled: isAdmin,
  });

  const [tab, setTab] = useState<Tab>("content");

  if (!isAdmin) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-2xl font-semibold">Admin CMS</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Content desk for Panchang, rituals, chants, events and dāna.
          </p>
        </header>
        <section className="rounded-3xl border border-border bg-card p-6 text-center shadow-soft">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary">
            <Lock className="size-5 text-secondary-foreground" />
          </span>
          <h2 className="mt-3 font-display text-lg font-semibold">Admin access required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This desk is reserved for the Foundation's administrators. Ask an existing admin to
            grant you access from Roles & permissions.
          </p>
        </section>
      </div>
    );
  }

  const rows = (data.data?.rows ?? {}) as Record<string, Record<string, any>[]>;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Admin CMS</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything the app shows is edited here — content, events, dāna and people.
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["content", "Content"],
            ["dana", "Dāna & payments"],
            ["roles", "Roles & permissions"],
            ["people", "Members"],
            ["ai", "AI settings"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
              (tab === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {data.isLoading && <p className="text-sm text-muted-foreground">Loading the desk…</p>}
      {data.error && (
        <p className="text-sm text-destructive">
          {data.error instanceof Error ? data.error.message : "Could not load the desk."}
        </p>
      )}

      {tab === "content" && (
        <>
          {COLLECTIONS.filter((c) =>
            ["panchang_days", "rituals", "chants", "festivals", "live_events"].includes(c.table),
          ).map((c) => (
            <Collection key={c.table} spec={c} rows={rows[c.table] ?? []} />
          ))}
          <ChantAudioDesk />
          <MediaLibraryDesk />
        </>
      )}

      {tab === "dana" && (
        <>
          {COLLECTIONS.filter((c) =>
            ["donation_classes", "donation_drives", "payment_settings"].includes(c.table),
          ).map((c) => (
            <Collection key={c.table} spec={c} rows={rows[c.table] ?? []} />
          ))}
          <Pledges rows={(data.data?.donations ?? []) as Record<string, any>[]} />
        </>
      )}

      {tab === "roles" && (
        <RolesPermissions
          members={(data.data?.members ?? []) as Record<string, any>[]}
          roles={(data.data?.memberRoles ?? []) as Record<string, any>[]}
        />
      )}

      {tab === "people" && (
        <People
          members={(data.data?.members ?? []) as Record<string, any>[]}
          roles={(data.data?.memberRoles ?? []) as Record<string, any>[]}
          signups={(data.data?.signups ?? []) as Record<string, any>[]}
          invitations={(data.data?.invitations ?? []) as Record<string, any>[]}
        />
      )}

      {tab === "ai" && <AiSettingsPanel />}
    </div>
  );
}

/** A collapsible list of records with an inline editor for each. */
function Collection({
  spec,
  rows,
}: {
  spec: (typeof COLLECTIONS)[number];
  rows: Record<string, any>[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const sorted = [...rows].sort((a, b) =>
    String(a[spec.labelField] ?? "").localeCompare(String(b[spec.labelField] ?? "")),
  );

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    await queryClient.invalidateQueries({ queryKey: ["public-content"] });
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-baseline justify-between gap-3 text-left"
      >
        <span>
          <span className="block font-display text-base font-semibold">{spec.title}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{spec.detail}</span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-primary">{rows.length}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-2">
          {!spec.singleton && (
            <button
              type="button"
              onClick={() => setEditing(editing === "new" ? null : "new")}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/50 px-3 py-1.5 text-xs font-semibold text-primary"
            >
              <Plus className="size-3.5" /> New entry
            </button>
          )}

          {editing === "new" && (
            <RecordForm
              spec={spec}
              row={{}}
              onDone={async () => {
                setEditing(null);
                await refreshAll();
              }}
            />
          )}

          <ul className="divide-y divide-border">
            {sorted.map((row) => (
              <li key={row["id"]} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(editing === row["id"] ? null : row["id"])}
                  className="flex w-full items-baseline justify-between gap-3 text-left"
                >
                  <span className="truncate text-sm font-medium">{row[spec.labelField]}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {spec.subField ? row[spec.subField] : ""}
                    {row["published"] === false ? " · draft" : ""}
                  </span>
                </button>
                {editing === row["id"] && (
                  <RecordForm
                    spec={spec}
                    row={row}
                    onDone={async () => {
                      setEditing(null);
                      await refreshAll();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function RecordForm({
  spec,
  row,
  onDone,
}: {
  spec: (typeof COLLECTIONS)[number];
  row: Record<string, any>;
  onDone: () => void;
}) {
  const [values, setValues] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    spec.fields.forEach((field) => {
      const v = row[field.name];
      initial[field.name] =
        field.kind === "json" ? JSON.stringify(v ?? [], null, 0) : (v ?? (field.kind === "boolean" ? false : ""));
    });
    return initial;
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const payload: Record<string, any> = {};
      for (const field of spec.fields) {
        const v = values[field.name];
        if (field.kind === "json") payload[field.name] = JSON.parse(v || "[]");
        else if (field.kind === "number") payload[field.name] = v === "" ? null : Number(v);
        else if (field.kind === "boolean") payload[field.name] = !!v;
        else payload[field.name] = v === "" ? null : v;
      }
      if (row["id"] !== undefined) payload["id"] = row["id"];
      if (spec.singleton) payload["id"] = 1;
      await adminUpsert({ data: { table: spec.table, values: payload } });
      toast.success(`${spec.title} saved`);
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await adminDelete({ data: { table: spec.table, id: row["id"] } });
      toast.success("Entry deleted");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-border p-4">
      {spec.fields.map((field) => (
        <div key={field.name} className="block text-sm">
          <span className="text-muted-foreground">{field.label}</span>
          {field.kind === "boolean" ? (
            <span className="mt-1 flex items-center gap-2">
              <input
                type="checkbox"
                checked={!!values[field.name]}
                onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.checked }))}
                className="size-4"
              />
              <span className="text-xs text-muted-foreground">
                {values[field.name] ? "Yes" : "No"}
              </span>
            </span>
          ) : field.kind === "audio" ? (
            <div className="mt-1">
              <AudioUploadField
                value={String(values[field.name] ?? "")}
                onChange={(url) => setValues((v) => ({ ...v, [field.name]: url }))}
                category={spec.table}
              />
            </div>
          ) : field.kind === "textarea" || field.kind === "json" ? (
            <textarea
              rows={field.kind === "json" ? 3 : 3}
              value={values[field.name] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
              className={inputClass}
            />
          ) : (
            <input
              type={field.kind === "date" ? "date" : field.kind === "number" ? "number" : "text"}
              value={values[field.name] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
              className={inputClass}
            />
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="surface-ember flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save"}
        </button>
        {row["id"] !== undefined && !spec.singleton && (
          <button
            type="button"
            disabled={busy}
            onClick={remove}
            aria-label="Delete entry"
            className="grid w-12 place-items-center rounded-xl border border-destructive/50 text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/** UPI pledges waiting for the seva desk to confirm. */
function Pledges({ rows }: { rows: Record<string, any>[] }) {
  const queryClient = useQueryClient();

  const setStatus = async (id: string, status: "received" | "rejected") => {
    try {
      await adminSetDonationStatus({ data: { id, status } });
      await queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      await queryClient.invalidateQueries({ queryKey: ["public-content"] });
      toast.success(status === "received" ? "Dāna confirmed" : "Pledge rejected");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update the pledge.");
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <ShieldCheck className="size-5 text-primary" /> Dāna pledges
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Confirm a pledge once the UPI reference is matched in the bank statement.
      </p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No pledges yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border text-sm">
          {rows.map((d) => (
            <li key={d["id"]} className="space-y-2 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{formatINR(Number(d["amount"]))}</span>
                <span className="text-xs text-muted-foreground uppercase">
                  {String(d["status"]).replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {d["class_slug"]}
                {d["drive_slug"] ? ` · ${d["drive_slug"]}` : ""}
                {d["upi_reference"] ? ` · ref ${d["upi_reference"]}` : " · no reference"}
              </p>
              {d["status"] !== "received" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(d["id"], "received")}
                    className="rounded-full border border-primary/50 px-3 py-1.5 text-xs font-semibold text-primary"
                  >
                    Mark received
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(d["id"], "rejected")}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground"
                  >
                    Reject
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Members, their invitations, roles, sign-up counts and personal birthday blessings. */
function People({
  members,
  roles,
  signups,
  invitations = [],
}: {
  members: Record<string, any>[];
  roles: Record<string, any>[];
  signups: Record<string, any>[];
  invitations?: Record<string, any>[];
}) {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // Invitation form state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteNote, setInviteNote] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);
  const [lastInviteResult, setLastInviteResult] = useState<{
    email: string;
    mailtoUrl: string;
    appUrl: string;
    inviteText: string;
    emailSent: boolean;
    message: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-data"] });

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setSendingInvite(true);
    setLastInviteResult(null);

    try {
      const res = await adminInviteMember({
        email,
        message: inviteNote.trim(),
        appUrl: window.location.origin,
      });

      await refresh();
      setInviteEmail("");
      setInviteNote("");
      setLastInviteResult(res);

      if (res.emailSent) {
        toast.success(`Invitation email delivered directly to ${email}!`);
      } else {
        toast.warning(
          `Invitation created for ${email}. Note: Background delivery requires an email service key. Click "Open in Mail App" to send now.`,
          { duration: 6000 }
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create invitation.");
    } finally {
      setSendingInvite(false);
    }
  };

  const handleDeleteInvite = async (id: string) => {
    try {
      await adminDeleteInvitation({ id });
      await refresh();
      toast.success("Invitation removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove invitation.");
    }
  };

  const handleCopyInviteLink = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedLink(true);
    toast.success("Invitation link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const saveMessage = async (userId: string) => {
    try {
      await adminSetBirthdayMessage({ data: { user_id: userId, message } });
      await refresh();
      setOpenId(null);
      toast.success("Birthday blessing saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the message.");
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Invite New Member */}
      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UserPlus className="size-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Invite New Member
            </h2>
            <p className="text-xs text-muted-foreground">
              Send an invitation email with a direct link to join and download the Aaryam app.
            </p>
          </div>
        </div>

        <form onSubmit={handleSendInvite} className="mt-4 space-y-3">
          <div>
            <label htmlFor="invite-email" className="block text-xs font-semibold text-foreground">
              Member's Email Address
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="sadhaka@example.com"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="invite-note" className="block text-xs font-semibold text-foreground">
              Personal Note (Optional)
            </label>
            <input
              id="invite-note"
              type="text"
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="e.g. Gurudev welcomes you to daily Panchang & rituals"
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={sendingInvite || !inviteEmail.trim()}
            className="surface-ember flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
          >
            <Send className="size-4" />
            {sendingInvite ? "Creating invitation…" : "Send Invitation"}
          </button>
        </form>

        {/* Feedback card with quick action buttons */}
        {lastInviteResult && (
          <div
            className={`mt-4 rounded-2xl border p-4 text-sm ${
              lastInviteResult.emailSent
                ? "border-emerald-500/20 bg-emerald-500/5"
                : "border-amber-500/30 bg-amber-500/10"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {lastInviteResult.emailSent ? (
                <Check className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">
                  {lastInviteResult.emailSent
                    ? `Invitation email successfully delivered to ${lastInviteResult.email}!`
                    : `Invitation recorded for ${lastInviteResult.email}`}
                </p>
                {lastInviteResult.emailSent ? (
                  <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                    The invitation email was automatically dispatched to {lastInviteResult.email} in the background.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                    Tap <strong>"Open in Mail App"</strong> below to send the pre-written invitation instantly from your email app, or copy the link to share on WhatsApp.
                  </p>
                )}
                <p className="mt-2 truncate text-xs text-muted-foreground">
                  App Link: <span className="font-mono text-foreground">{lastInviteResult.appUrl}</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={lastInviteResult.mailtoUrl}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                  >
                    <Mail className="size-3.5 text-white" />
                    Open in Mail App (Send Now)
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(lastInviteResult.appUrl)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-accent"
                  >
                    {copiedLink ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                    {copiedLink ? "Copied" : "Copy App Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(lastInviteResult.inviteText)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-accent"
                  >
                    <Copy className="size-3.5" />
                    Copy Message Text
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Sent Invitations List */}
      {invitations.length > 0 && (
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-foreground">
              <Mail className="size-4 text-primary" /> Sent Invitations
            </h3>
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
              {invitations.length}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {invitations.map((inv) => {
              const appUrl = window.location.origin;
              const mailto = `mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent(
                "Invitation to join Aaryam Foundation"
              )}&body=${encodeURIComponent(
                `Namaste,\n\nYou have been invited by the Aaryam Foundation administration to join the Aaryam companion app.\n\nExperience daily Panchang & Muhurta, guided rituals, Vedic chants, and seva:\n${appUrl}\n\nWarm regards,\nAaryam Foundation`
              )}`;

              return (
                <li
                  key={inv.id}
                  className="flex flex-col gap-2 rounded-2xl border border-border bg-background/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {inv.email}
                      </span>
                      {inv.status === "delivered" ? (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[0.65rem] font-semibold text-emerald-600 dark:text-emerald-400">
                          Delivered
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-700 dark:text-amber-400">
                          Manual / Link
                        </span>
                      )}
                    </div>
                    <span className="block truncate text-xs text-muted-foreground">
                      Invited {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : "recently"}
                      {inv.invited_by ? ` by ${inv.invited_by}` : ""}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={mailto}
                      title="Send via Mail App"
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <Mail className="size-3 text-primary" /> Mail
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyInviteLink(
                          `Namaste! You have been invited to join the Aaryam app: ${appUrl}`
                        )
                      }
                      title="Copy invite message"
                      className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteInvite(inv.id)}
                      title="Remove invitation"
                      className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 3. Registered Members List */}
      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
          <Users className="size-5 text-primary" /> Active Members
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {members.length} accounts · {signups.length} event sign-ups
        </p>

        <ul className="mt-4 space-y-3">
          {members.map((m) => {
            const isAdmin = roles.some((r) => r["user_id"] === m["id"] && r["role"] === "admin");
            const mine = signups.filter((s) => s["user_id"] === m["id"]).length;
            const open = openId === m["id"];
            return (
              <li key={m["id"]} className="rounded-2xl border border-border p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {m["full_name"] || m["email"] || "Sādhaka"}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {m["email"]} · {m["dob"] ? `DOB ${m["dob"]}` : "no DOB"} · {mine} sign-ups
                    </span>
                  </span>
                  {isAdmin && (
                    <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-accent-foreground uppercase">
                      Admin
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenId(open ? null : m["id"]);
                      setMessage(m["birthday_message"] ?? "");
                    }}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
                  >
                    Birthday message
                  </button>
                </div>

                {open && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="A personal Janma-dina blessing from Gurudev…"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => saveMessage(m["id"])}
                      className="surface-ember w-full rounded-xl py-2.5 text-sm font-semibold"
                    >
                      Save blessing
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const ROLE_INFO: { role: "admin" | "editor" | "member"; label: string; perms: string[] }[] = [
  {
    role: "admin",
    label: "Admin",
    perms: ["Full content desk", "Dāna & UPI settings", "Confirm pledges", "Grant / revoke roles", "Birthday blessings"],
  },
  { role: "editor", label: "Editor", perms: ["Reserved for content editing (read-only today)"] },
  { role: "member", label: "Member", perms: ["Use the app", "Event sign-ups", "Pledge dāna"] },
];

/** Admin-only module: who holds which role, and what each role may do. */
function RolesPermissions({
  members,
  roles,
}: {
  members: Record<string, any>[];
  roles: Record<string, any>[];
}) {
  const queryClient = useQueryClient();
  const { userId } = usePreferences();
  const [q, setQ] = useState("");

  const has = (uid: string, role: string) =>
    roles.some((r) => r["user_id"] === uid && r["role"] === role);

  const setRole = async (uid: string, role: "admin" | "editor", grant: boolean) => {
    try {
      await adminSetRole({ data: { user_id: uid, role, grant } });
      await queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success(`${role === "admin" ? "Admin" : "Editor"} role ${grant ? "granted" : "removed"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not change the role.");
    }
  };

  const term = q.trim().toLowerCase();
  const list = members
    .filter(
      (m) =>
        !term ||
        String(m["email"] ?? "").toLowerCase().includes(term) ||
        String(m["full_name"] ?? "").toLowerCase().includes(term),
    )
    .sort((a, b) => Number(has(b["id"], "admin")) - Number(has(a["id"], "admin")));
  const adminCount = members.filter((m) => has(m["id"], "admin")).length;

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <ShieldCheck className="size-5 text-primary" /> Permissions by role
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {ROLE_INFO.map((r) => (
            <div key={r.role} className="rounded-2xl border border-border p-4">
              <p className="text-sm font-semibold">{r.label}</p>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {r.perms.map((p) => (
                  <li key={p}>· {p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">Assign roles</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {adminCount} admin{adminCount === 1 ? "" : "s"} · {members.length} accounts. Members must
          sign up before they appear here.
        </p>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or email"
          className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
        />
        <ul className="mt-4 space-y-3">
          {list.map((m) => {
            const isAdmin = has(m["id"], "admin");
            const isEditor = has(m["id"], "editor");
            const self = m["id"] === userId;
            return (
              <li key={m["id"]} className="rounded-2xl border border-border p-4">
                <p className="truncate text-sm font-semibold">
                  {m["full_name"] || m["email"] || "Sādhaka"} {self && "(you)"}
                </p>
                <p className="truncate text-xs text-muted-foreground">{m["email"]}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={self && isAdmin}
                    onClick={() => setRole(m["id"], "admin", !isAdmin)}
                    className={
                      "rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 " +
                      (isAdmin ? "border-primary bg-primary text-primary-foreground" : "border-border")
                    }
                  >
                    {isAdmin ? "Admin ✓" : "Make admin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole(m["id"], "editor", !isEditor)}
                    className={
                      "rounded-full border px-3 py-1.5 text-xs font-semibold " +
                      (isEditor ? "border-primary bg-primary text-primary-foreground" : "border-border")
                    }
                  >
                    {isEditor ? "Editor ✓" : "Make editor"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
