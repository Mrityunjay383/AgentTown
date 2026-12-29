import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("GET /world", () => {
    it("returns the initial world state", async () => {
        const response = await request(app).get("/world");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            tick: 0,
            agents: [
                {
                    id: "agent-mira",
                    name: "Mira",
                    goal: "MAXIMIZE_PROFIT",
                    cash: 400,
                    reservedCash: 0,
                    reputation: 50,
                    inventory: { food: 10 },
                    land: 0,
                },
                {
                    id: "agent-bram",
                    name: "Bram",
                    goal: "MAINTAIN_REPUTATION",
                    cash: 400,
                    reservedCash: 0,
                    reputation: 50,
                    inventory: { food: 10 },
                    land: 0,
                },
                {
                    id: "agent-cora",
                    name: "Cora",
                    goal: "ACCUMULATE_FOOD",
                    cash: 400,
                    reservedCash: 0,
                    reputation: 50,
                    inventory: { food: 10 },
                    land: 5,
                },
            ],
            system: {
                cash: 10_000,
                food: 500,
                land: 100,
                buysFoodAt: 3,
                sellsFoodAt: 3,
                sellsLandAt: 250,
            },
            productions: [],
            nextProductionId: 1,
            jobs: [],
            nextJobId: 1,
        });
    });
});

describe("POST /world/tick", () => {
    it("advances the simulation by one tick", async () => {
        const response = await request(app).post("/world/tick");

        expect(response.status).toBe(200);
        expect(response.body.world.tick).toBe(1);
        expect(response.body.world.agents).toHaveLength(3);
        expect(response.body.decisions).toHaveLength(3);
    });
});

describe("GET /world/history", () => {
    it("returns decisions recorded during the simulation", async () => {
        await request(app).post("/world/tick");

        const response = await request(app).get("/world/history");

        expect(response.status).toBe(200);
        expect(response.body.length).toBeGreaterThan(0);
    });
});
