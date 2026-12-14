import { Router, type Request } from "express";
import { pool } from "../db.js";

export const reservationsRouter = Router();


function getClientId(req: Request): string | undefined {
  return req.header("X-Client-Id");
}


reservationsRouter.get("/chargers", async (req, res) => {
  const result = await pool.query(
    `SELECT id, name, location, power_kw AS "powerKw" FROM chargers ORDER BY id`
  );
  res.json(result.rows);
});


reservationsRouter.get("/busy-slots", async (req, res) => {
  const result = await pool.query(
    `SELECT charger_id AS "chargerId", starts_at AS "startsAt", ends_at AS "endsAt"
     FROM reservations WHERE ends_at > now() ORDER BY starts_at`
  );
  res.json(result.rows);
});


reservationsRouter.get("/reservations", async (req, res) => {
  const clientId = getClientId(req);
  if (!clientId) {
    res.status(400).json({ error: "Missing X-Client-Id header" });
    return;
  }
  const result = await pool.query(
    `SELECT r.id, r.charger_id AS "chargerId", c.name AS "chargerName",
            r.starts_at AS "startsAt", r.ends_at AS "endsAt"
     FROM reservations r JOIN chargers c ON c.id = r.charger_id
     WHERE r.client_id = $1 ORDER BY r.starts_at`,
    [clientId]
  );
  res.json(result.rows);
});


reservationsRouter.post("/reservations", async (req, res) => {
  const clientId = getClientId(req);
  const { chargerId, startsAt, durationHours } = req.body ?? {};
  const start = new Date(startsAt);

 
  if (!clientId || !Number.isInteger(chargerId) || isNaN(start.getTime())
      || !Number.isInteger(durationHours) || durationHours < 1 || durationHours > 6) {
    res.status(400).json({ error: "Invalid reservation data" });
    return;
  }
  if (start.getTime() < Date.now()) {
    res.status(400).json({ error: "Reservation must be in the future" });
    return;
  }
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

  try {
    const result = await pool.query(
      `INSERT INTO reservations (charger_id, client_id, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, charger_id AS "chargerId", starts_at AS "startsAt", ends_at AS "endsAt"`,
      [chargerId, clientId, start, end]
    );
    res.status(201).json(result.rows[0]);          // 201 = utworzono
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23P01") {                         // baza: termin się nakłada
      res.status(409).json({ error: "This slot is already taken" });
      return;
    }
    if (code === "23503") {                         // baza: nie ma takiej ładowarki
      res.status(404).json({ error: "Charger not found" });
      return;
    }
    throw error;
  }
});


reservationsRouter.delete("/reservations/:id", async (req, res) => {
  const result = await pool.query(
    `DELETE FROM reservations WHERE id = $1 AND client_id = $2`,
    [Number(req.params.id), getClientId(req) ?? ""]
  );
  if (result.rowCount === 0) {
    res.status(404).json({ error: "Reservation not found" });
    return;
  }
  res.status(204).end();                            // 204 = usunięto, brak treści
});