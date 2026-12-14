import { Router } from "express";
import { MAX_ACTIVE_RESERVATIONS_PER_CLIENT } from "../core/constants.js";
import { HttpError } from "../core/errors.js";
import { readClientId, requireClientId, writeRateLimit } from "../core/middleware.js";
import {
  createReservation,
  deleteClientReservation,
  listBusySlots,
  listClientReservations,
} from "./reservationRepository.js";
import { parseReservationId, parseReservationInput } from "./reservationValidation.js";

export const reservationRouter = Router();

reservationRouter.get("/busy-slots", async (req, res) => {
  res.json(await listBusySlots(readClientId(req)));
});

reservationRouter.get("/reservations", async (req, res) => {
  res.json(await listClientReservations(requireClientId(req)));
});

reservationRouter.post("/reservations", writeRateLimit, async (req, res) => {
  const clientId = requireClientId(req);
  const input = parseReservationInput(req.body);
  const reservation = await createReservation({ ...input, clientId }, MAX_ACTIVE_RESERVATIONS_PER_CLIENT);
  res.status(201).json(reservation);
});

reservationRouter.delete("/reservations/:id", writeRateLimit, async (req, res) => {
  const clientId = requireClientId(req);
  const id = parseReservationId(req.params.id);
  if (!(await deleteClientReservation(id, clientId))) {
    throw new HttpError(404, "RESERVATION_NOT_FOUND", "Reservation not found");
  }
  res.status(204).end();
});
