import { Router } from "express";
import { createInitialWorld } from "../config/initialWorld.js";
import { Simulation } from "../simulation/simulation.js";

const router = Router();

const simulation = new Simulation(createInitialWorld());

router.get("/", (_req, res) => {
    res.json(simulation.getWorld());
});

router.get("/history", (_req, res) => {
    res.json(simulation.getHistory());
});

router.post("/tick", (_req, res) => {
    res.json(simulation.runTick());
});

export default router;
