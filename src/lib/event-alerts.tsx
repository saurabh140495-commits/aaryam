import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { removeSignup, saveMyProfile, saveSignup } from "@/lib/account.functions";
import { usePreferences, useMyAccount } from "@/lib/preferences";

export type AlertSignup = {
  name: string;
  contact: string;
  eventIds: string[];
};

/**
 * Live-stream and seva alerts, stored against the signed-in account so the
 * Foundation's desk can see exactly who to notify.
 */
export function useEventAlerts() {
  const { signedIn, fullName, phone, email } = usePreferences();
  const account = useMyAccount();
  const queryClient = useQueryClient();

  const rows = account.data?.signups ?? [];
  const eventIds = rows.filter((r) => r.notify).map((r) => r.event_key);

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["my-account"] }),
    [queryClient],
  );

  const register = useCallback(
    async (name: string, contact: string, ids: string[]) => {
      if (!signedIn) return;
      await saveMyProfile({ data: { full_name: name, phone: contact } });
      await Promise.all(ids.map((id) => saveSignup({ data: { event_key: id, notify: true } })));
      await refresh();
    },
    [signedIn, refresh],
  );

  const toggleEvent = useCallback(
    async (eventId: string, title?: string, date?: string, kind?: string) => {
      if (!signedIn) return;
      if (eventIds.includes(eventId)) await removeSignup({ data: { event_key: eventId } });
      else
        await saveSignup({
          data: {
            event_key: eventId,
            event_title: title ?? "",
            event_date: date ?? null,
            kind: kind ?? "live",
            notify: true,
          },
        });
      await refresh();
    },
    [signedIn, eventIds, refresh],
  );

  const unsubscribeAll = useCallback(async () => {
    await Promise.all(eventIds.map((id) => removeSignup({ data: { event_key: id } })));
    await refresh();
  }, [eventIds, refresh]);

  return {
    ready: !account.isLoading,
    signup: { name: fullName ?? "", contact: phone ?? email ?? "", eventIds } as AlertSignup,
    // Signed-in accounts already carry an email (and maybe a phone) — no extra form needed.
    registered: signedIn && !!(phone || email),
    isSubscribed: (id: string) => eventIds.includes(id),
    register,
    toggleEvent,
    unsubscribeAll,
  };
}
