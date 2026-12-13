import express from "express";
import { fetchGeneration } from "./energy/carbonIntensityClient.js";

export const app = express();

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

app.get("/api/generation", async (req, res) => {
    const { from, to } = req.query;
    try {
        const generationData = await fetchGeneration(from as string, to as string);
        res.status(200).json(generationData);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});