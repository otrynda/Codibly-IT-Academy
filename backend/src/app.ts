import express from "express";
import { getEnergyMix, getBestWindow } from "./energy/energyService.js";
import cors from "cors";
import { reservationsRouter } from "./reservations/reservationRoutes.js";

export const app = express();

app.use(express.json());
app.use(cors());
app.use("/api", reservationsRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/energy/mix", async (req, res) => {
  try {
    res.json(await getEnergyMix());
  } catch (error) {
    res.status(502).json({ error: (error as Error).message });
  }
});

app.get("/api/energy/best-window", async (req, res) => {
  const hours = Number(req.query.hours);
  if (!Number.isInteger(hours) || hours < 1 || hours > 6) {
    res.status(400).json({ error: "hours must be an integer between 1 and 6" });
    return;
  }
  try {
    const window = await getBestWindow(hours);
    if (!window) {
      res.status(404).json({ error: "Not enough forecast data" });
      return;
    }
    res.json(window);
  } catch (error) {
    res.status(502).json({ error: (error as Error).message });
  }
});