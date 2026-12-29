import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarDays, Check, Copy, HandCoins, Heart, QrCode } from "lucide-react";
import { toast } from "sonner";

import { DonationDriveCard } from "@/components/DonationDriveCard";
import { createDonation } from "@/lib/account.functions";
import { publicContentQueryOptions, useContent } from "@/lib/cms";
import { usePreferences, useMyAccount } from "@/lib/preferences";
import { formatLongDate } from "@/lib/vedic-data";
import { formatINR, type DonationClass, type DonationClassId } from "@/lib/donation-data";

export const Route = createFileRoute("/donate")({
  validateSearch: (search: Record<string, unknown>) => ({
    cause: typeof search["cause"] === "string" ? (search["cause"] as DonationClassId) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Dāna — Eye Camps, Plantation, Adopt a Family · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Give to a clearly demarcated cause — free eye camps, plantation drives, adopting families, cow and stray care, annadāna, Veda learning and lamp seva.",
      },
      {
        property: "og:title",
        content: "Dāna — Eye Camps, Plantation, Adopt a Family · Aaryam Foundation",
      },
      {
        property: "og:description",
        content:
          "Every donation class is ring-fenced to one seva, with dated drives linked to the Panchang calendar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicContentQueryOptions),
  component: DonatePage,
});

function DonatePage() {
  const { cause } = Route.useSearch();
  const { mode } = usePreferences();
  const { donationClasses, donationDrives, payment } = useContent();
  const account = useMyAccount();
  const elder = mode === "elder";

  const [openId, setOpenId] = useState<DonationClassId | null>(cause ?? null);
  const [amounts, setAmounts] = useState<Record<string, number>>({});

  const upcoming = donationDrives.slice().sort((a, b) => a.date.localeCompare(b.date));
  const myDonations = account.data?.donations ?? [];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Dāna</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Each class of giving is kept separate, so your offering reaches exactly the seva you chose.
        </p>
      </header>

      <section className="space-y-3">
        {donationClasses.map((cls) => {
          const open = openId === cls.id;
          const drives = donationDrives.filter((d) => d.classId === cls.id);
          const chosen = amounts[cls.id] ?? cls.amounts[1] ?? cls.amounts[0] ?? 501;
          return (
            <article
              key={cls.id}
              className={
                "overflow-hidden rounded-3xl border bg-card shadow-soft " +
                (open ? "border-primary/50" : "border-border")
              }
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : cls.id)}
                aria-expanded={open}
                className="w-full px-5 py-4 text-left"
              >
                <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                  {cls.sanskrit}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold">{cls.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{cls.purpose}</p>
                {drives.length > 0 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-primary">
                    <CalendarDays className="size-3.5" />
                    {drives.length} scheduled {drives.length === 1 ? "drive" : "drives"} on the
                    calendar
                  </p>
                )}
              </button>

              {open && (
                <div className="border-t border-border px-5 pt-4 pb-5">
                  {!elder && <p className="text-sm text-muted-foreground">{cls.detail}</p>}
                  <p className="mt-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-2 text-sm">
                    {cls.impact}
                  </p>

                  <p className="mt-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Choose an offering
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cls.amounts.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAmounts((p) => ({ ...p, [cls.id]: a }))}
                        className={
                          "rounded-full border px-4 py-2 text-sm font-semibold transition-colors " +
                          (chosen === a
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-foreground hover:border-primary/50")
                        }
                      >
                        {formatINR(a)}
                      </button>
                    ))}
                  </div>

                  <UpiOffering
                    cls={cls}
                    amount={chosen}
                    payment={payment}
                    onRecorded={() => account.refetch()}
                  />

                  {drives.map((d) => (
                    <DonationDriveCard key={d["id"]} drive={d} showDate />
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {myDonations.length > 0 && (
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Your dāna</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {myDonations.map((d) => (
              <li key={d["id"]} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-semibold">{formatINR(Number(d["amount"]))}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {d["class_slug"]}
                    {d["upi_reference"] ? ` · ref ${d["upi_reference"]}` : ""}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-accent-foreground uppercase">
                  {String(d["status"]).replace(/_/g, " ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CalendarDays className="size-5 text-primary" />
          Drive calendar
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every drive sits on the Panchang calendar too — open the date to sign up or set a reminder.
        </p>
        <ul className="mt-3 space-y-2">
          {upcoming.map((d) => (
            <li key={d["id"]}>
              <Link
                to="/calendar"
                search={{ date: d["date"] }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3 text-left transition-colors hover:border-primary/50"
              >
                <span>
                  <span className="block text-xs tracking-wide text-muted-foreground uppercase">
                    {formatLongDate(d["date"])}
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold">{d["title"]}</span>
                </span>
                <Heart className="size-4 shrink-0 text-gold" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type Payment = { upi_id: string; payee_name: string; qr_image_url: string | null; instructions: string } | null;

/** Pay by UPI, then record the reference so the seva desk can confirm it. */
function UpiOffering({
  cls,
  amount,
  payment,
  onRecorded,
}: {
  cls: DonationClass;
  amount: number;
  payment: Payment;
  onRecorded: () => void;
}) {
  const [showPay, setShowPay] = useState(false);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const upiId = payment?.upi_id ?? "aaryamfoundation@upi";
  const payee = payment?.payee_name ?? "Aaryam Foundation";
  const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payee)}&am=${amount}&cu=INR&tn=${encodeURIComponent(cls.sanskrit)}`;

  const record = async () => {
    setBusy(true);
    try {
      await createDonation({
        data: {
          class_slug: cls.id,
          amount,
          upi_reference: reference.trim() || null,
        },
      });
      setDone(true);
      setReference("");
      onRecorded();
      toast.success(`${formatINR(amount)} recorded for ${cls.sanskrit}`, {
        description: "The seva desk will confirm your payment and send the receipt.",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not record your dāna.");
    } finally {
      setBusy(false);
    }
  };

  if (!showPay) {
    return (
      <button
        type="button"
        onClick={() => setShowPay(true)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
      >
        {done ? <Check className="size-4" /> : <HandCoins className="size-4" />}
        {done ? "Give again" : `Offer ${formatINR(amount)}`}
      </button>
    );
  }

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <QrCode className="size-4 text-primary" /> Pay {formatINR(amount)} by UPI
      </p>

      {payment?.qr_image_url && (
        <img
          src={payment.qr_image_url}
          alt={`UPI QR code for ${payee}`}
          className="mx-auto size-44 rounded-xl border border-border bg-card object-contain p-2"
        />
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">UPI ID</span>
          <span className="block truncate font-semibold">{upiId}</span>
        </span>
        <button
          type="button"
          aria-label="Copy UPI ID"
          onClick={() => {
            void navigator.clipboard?.writeText(upiId);
            toast.success("UPI ID copied");
          }}
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-border"
        >
          <Copy className="size-4" />
        </button>
      </div>

      <a
        href={upiLink}
        className="flex w-full items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
      >
        Open UPI app
      </a>

      <p className="text-xs text-muted-foreground">
        {payment?.instructions ??
          "Pay to the UPI ID above, then enter the reference number so we can confirm your dāna."}
      </p>

      <label className="block text-sm">
        <span className="text-muted-foreground">UPI reference number</span>
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          inputMode="numeric"
          placeholder="e.g. 418293746512"
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
        />
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={record}
          className="surface-ember flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {busy ? "Recording…" : "I have paid"}
        </button>
        <button
          type="button"
          onClick={() => setShowPay(false)}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
}
