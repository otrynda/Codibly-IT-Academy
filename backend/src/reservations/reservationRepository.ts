import type { BusySlot, Reservation } from "../../../shared/api-types.js";
import { PG_EXCLUSION_VIOLATION, PG_FOREIGN_KEY_VIOLATION, pgErrorCode, pool, withTransaction } from "../core/db.js";
import { HttpError } from "../core/errors.js";

type WithDates<T extends { startsAt: string; endsAt: string }> = Omit<T, "startsAt" | "endsAt"> & {
  startsAt: Date;
  endsAt: Date;
};

export type BusySlotRow = WithDates<BusySlot>;
export type ReservationRow = WithDates<Reservation>;

export interface NewReservation {
  chargerId: number;
  clientId: string;
  start: Date;
  end: Date;
}

export async function listBusySlots(clientId: string | undefined): Promise<BusySlotRow[]> {
  const result = await pool.query<BusySlotRow>(
    `SELECT charger_id AS "chargerId", starts_at AS "startsAt", ends_at AS "endsAt",
            COALESCE(client_id = $1, false) AS "isMine"
     FROM reservations
     WHERE ends_at > now()
     ORDER BY starts_at`,
    [clientId ?? null],
  );
  return result.rows;
}

export async function listClientReservations(clientId: string): Promise<ReservationRow[]> {
  const result = await pool.query<ReservationRow>(
    `SELECT r.id, r.charger_id AS "chargerId", c.name AS "chargerName",
            r.starts_at AS "startsAt", r.ends_at AS "endsAt"
     FROM reservations r
     JOIN chargers c ON c.id = r.charger_id
     WHERE r.client_id = $1
     ORDER BY r.starts_at`,
    [clientId],
  );
  return result.rows;
}

export async function createReservation(input: NewReservation, maxActive: number): Promise<ReservationRow> {
  try {
    return await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))", [input.clientId]);

      const active = await client.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM reservations WHERE client_id = $1 AND ends_at > now()`,
        [input.clientId],
      );
      if (active.rows[0].count >= maxActive) {
        throw new HttpError(
          409,
          "RESERVATION_LIMIT",
          `You can have at most ${maxActive} upcoming reservations at the same time`,
        );
      }

      const inserted = await client.query<ReservationRow>(
        `INSERT INTO reservations (charger_id, client_id, starts_at, ends_at)
         VALUES ($1, $2, $3, $4)
         RETURNING id, charger_id AS "chargerId", starts_at AS "startsAt", ends_at AS "endsAt"`,
        [input.chargerId, input.clientId, input.start, input.end],
      );
      return inserted.rows[0];
    });
  } catch (error) {
    const code = pgErrorCode(error);
    if (code === PG_EXCLUSION_VIOLATION) {
      throw new HttpError(409, "SLOT_TAKEN", "This slot is already taken");
    }
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      throw new HttpError(404, "CHARGER_NOT_FOUND", "Charger not found");
    }
    throw error;
  }
}

export async function deleteClientReservation(id: number, clientId: string): Promise<boolean> {
  const result = await pool.query(`DELETE FROM reservations WHERE id = $1 AND client_id = $2`, [id, clientId]);
  return (result.rowCount ?? 0) > 0;
}
