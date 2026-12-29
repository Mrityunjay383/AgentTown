import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../../src/config/initialWorld.js";
import {
    harvestReadyProductions,
    idleLand,
    isBusy,
    startFarming,
} from "../../../src/rules/farming/farming.js";
import type { Agent, WorldState } from "../../../src/types/world.js";

function setup(land: number, cash = 400): { world: WorldState; cora: Agent } {
    const world = createInitialWorld();
    const cora = world.agents.find((agent) => agent.id === "agent-cora") as Agent;
    cora.land = land;
    cora.cash = cash;
    return { world, cora };
}

function farm(units: number) {
    return { type: "START_FARMING" as const, agentId: "agent-cora", units };
}

describe("farming", () => {
    it("charges the cost to the town and starts a growing production", () => {
        const { world, cora } = setup(3);
        world.tick = 5;

        const result = startFarming(world, cora, farm(2));

        expect(result.executed).toBe(true);
        expect(cora.cash).toBe(380);
        expect(world.system.cash).toBe(10_020);
        expect(world.productions).toEqual([
            {
                id: "production-1",
                ownerId: "agent-cora",
                workerId: "agent-cora",
                units: 2,
                cost: 20,
                foodYield: 40,
                startTick: 5,
                readyTick: 15,
                status: "GROWING",
                jobId: null,
            },
        ]);
        expect(world.nextProductionId).toBe(2);
    });

    it("makes the farmer busy and the farmed land no longer idle", () => {
        const { world, cora } = setup(3);

        startFarming(world, cora, farm(2));

        expect(isBusy(world, "agent-cora")).toBe(true);
        expect(isBusy(world, "agent-mira")).toBe(false);
        expect(idleLand(world, cora)).toBe(1);
    });

    it("refuses more than 3 units, even with more land", () => {
        const { world, cora } = setup(5);

        const result = startFarming(world, cora, farm(4));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("at most 3");
        expect(world.productions).toHaveLength(0);
        expect(cora.cash).toBe(400);
    });

    it("refuses to farm land the agent does not have idle", () => {
        const { world, cora } = setup(1);

        const result = startFarming(world, cora, farm(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("1 idle land");
        expect(world.productions).toHaveLength(0);
    });

    it("cannot spend reserved cash on farming", () => {
        const { world, cora } = setup(1, 100);
        cora.reservedCash = 95;

        const result = startFarming(world, cora, farm(1));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 5 available cash");
        expect(world.productions).toHaveLength(0);
    });

    it("refuses when the agent cannot pay the farming cost", () => {
        const { world, cora } = setup(3, 25);

        const result = startFarming(world, cora, farm(3));

        expect(result.executed).toBe(false);
        expect(cora.cash).toBe(25);
        expect(world.system.cash).toBe(10_000);
        expect(world.productions).toHaveLength(0);
    });

    it("harvests only when the ready tick arrives", () => {
        const { world, cora } = setup(1);
        startFarming(world, cora, farm(1));

        world.tick = 9;
        expect(harvestReadyProductions(world)).toHaveLength(0);
        expect(cora.inventory.food).toBe(10);

        world.tick = 10;
        const harvested = harvestReadyProductions(world);

        expect(harvested.map((production) => production.id)).toEqual(["production-1"]);
        expect(cora.inventory.food).toBe(30);
        expect(world.productions[0].status).toBe("HARVESTED");
        expect(isBusy(world, "agent-cora")).toBe(false);
        expect(idleLand(world, cora)).toBe(1);
    });

    it("never harvests the same production twice", () => {
        const { world, cora } = setup(1);
        startFarming(world, cora, farm(1));

        world.tick = 10;
        harvestReadyProductions(world);
        world.tick = 11;
        harvestReadyProductions(world);

        expect(cora.inventory.food).toBe(30);
    });
});
