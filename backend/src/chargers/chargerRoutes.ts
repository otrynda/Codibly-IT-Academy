import { Router } from "express";
import { listChargers } from "./chargerRepository.js";

export const chargerRouter = Router();

chargerRouter.get("/chargers", async (_req, res) => {
  res.json(await listChargers());
});
