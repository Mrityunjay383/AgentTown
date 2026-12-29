import { describe, expect, it } from "vitest";
import { findCurrentWork } from "../../../features/agents/currentWork";
import type { Agent, Production, WorldState } from "../../../types/world";

function agent(id: string, name: string): Agent {
    return {
        id,
        name,
        goal: "ACCUMULATE_FOOD",
        cash: 400,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 0 },
        land: 0,
    };
}

function production(overrides: Partial<Production>): Production {
    return {
        id: "production-1",
        ownerId: "agent-cora",
        workerId: "agent-cora",
        units: 2,
        cost: 20,
        foodYield: 40,
        startTick: 1,
        readyTick: 11,
        status: "GROWING",
        jobId: null,
        ...overrides,
    };
}

function world(productions: Production[]): WorldState {
    return {
        tick: 2,
        agents: [agent("agent-cora", "Cora"), agent("agent-bram", "Bram")],
        system: { cash: 0, food: 0, land: 0, buysFoodAt: 3, sellsFoodAt: 3, sellsLandAt: 250 },
        productions,
        jobs: [],
    };
}

describe("findCurrentWork", () => {
    it("finds the crop an agent is working and names the employer", () => {
        const work = findCurrentWork(
            world([production({ workerId: "agent-bram", jobId: "job-1" })]),
            "agent-bram",
        );

        expect(work?.production.id).toBe("production-1");
        expect(work?.employerName).toBe("Cora");
    });

    it("ignores crops that have been harvested", () => {
        expect(
            findCurrentWork(world([production({ status: "HARVESTED" })]), "agent-cora"),
        ).toBeUndefined();
    });

    it("returns nothing for an agent who is free", () => {
        expect(findCurrentWork(world([production({})]), "agent-bram")).toBeUndefined();
    });
});
