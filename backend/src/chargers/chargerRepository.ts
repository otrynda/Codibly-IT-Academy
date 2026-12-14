import type { Charger } from "../../../shared/api-types.js";
import { pool } from "../core/db.js";

export async function listChargers(): Promise<Charger[]> {
  const result = await pool.query<Charger>(
    `SELECT id, name, location, power_kw AS "powerKw", lat, lng
     FROM chargers
     ORDER BY id`,
  );
  return result.rows;
}
