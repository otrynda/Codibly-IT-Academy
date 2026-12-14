import { useState } from "react";
import type { Reservation } from "../../api";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatLocal, useLang } from "../../i18n";

export function MyReservationsSkeleton() {
  return (
    <ul className="mine" aria-hidden="true">
      {[0, 1].map((i) => (
        <li key={i}>
          <Skeleton width="min(460px, 70%)" />
          <Skeleton shape="block" width="6em" height="2.3em" />
        </li>
      ))}
    </ul>
  );
}

type Props = {
  reservations: Reservation[];
  chargerName: (id: number) => string;
  onCancel: (id: number) => Promise<void>;
};

export default function MyReservations({ reservations, chargerName, onCancel }: Props) {
  const { t, locale } = useLang();
  const [cancelling, setCancelling] = useState<number | null>(null);

  if (reservations.length === 0) {
    return <p className="muted">{t.none}</p>;
  }

  async function cancel(id: number) {
    setCancelling(id);
    try {
      await onCancel(id);
    } finally {
      setCancelling(null);
    }
  }

  return (
    <ul className="mine">
      {[...reservations]
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map((r) => (
          <li key={r.id}>
            <span>
              <b>{chargerName(r.chargerId)}</b> · {formatLocal(r.startsAt, locale)} – {formatLocal(r.endsAt, locale)}
            </span>
            <button type="button" disabled={cancelling === r.id} onClick={() => cancel(r.id)}>
              {t.cancel}
            </button>
          </li>
        ))}
    </ul>
  );
}
