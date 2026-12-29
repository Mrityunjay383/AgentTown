import { describe, expect, it } from "vitest";
import { settleLandPurchase } from "../../../src/rules/town/landPurchase.js";
import type { Agent, SystemState } from "../../../src/types/world.js";

function createMira(overrides: Partial<Agent> = {}): Agent {
    return {
        id: "agent-mira",
        name: "Mira",
        goal: "MAXIMIZE_PROFIT",
        cash: 600,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 0,
        ...overrides,
    };
}

function createSystem(overrides: Partial<SystemState> = {}): SystemState {
    return {
        cash: 1_000,
        food: 500,
        land: 100,
        buysFoodAt: 3,
        sellsFoodAt: 3,
        sellsLandAt: 250,
        ...overrides,
    };
}

function buyLand(units: number) {
    return { type: "BUY_LAND" as const, agentId: "agent-mira", units };
}

describe("land purchase", () => {
    it("moves land to the agent and cash to the system at the land price", () => {
        const mira = createMira();
        const system = createSystem();

        const result = settleLandPurchase(mira, system, buyLand(2));

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(500);
        expect(result.landReceived).toBe(2);
        expect(mira.cash).toBe(100);
        expect(mira.land).toBe(2);
        expect(system.cash).toBe(1_500);
        expect(system.land).toBe(98);
    });

    it("never creates or destroys cash or land", () => {
        const mira = createMira();
        const system = createSystem();

        settleLandPurchase(mira, system, buyLand(1));

        expect(mira.cash + system.cash).toBe(1_600);
        expect(mira.land + system.land).toBe(100);
    });

    it("cannot spend reserved cash", () => {
        const mira = createMira({ cash: 600, reservedCash: 400 });
        const system = createSystem();

        const result = settleLandPurchase(mira, system, buyLand(1));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 200 available cash");
        expect(mira).toEqual(createMira({ cash: 600, reservedCash: 400 }));
        expect(system).toEqual(createSystem());
    });

    it("fails without changes when the agent cannot afford it", () => {
        const mira = createMira({ cash: 499 });
        const system = createSystem();

        const result = settleLandPurchase(mira, system, buyLand(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 499 available cash");
        expect(mira).toEqual(createMira({ cash: 499 }));
        expect(system).toEqual(createSystem());
    });

    it("fails without changes when the system has too little land", () => {
        const mira = createMira();
        const system = createSystem({ land: 1 });

        const result = settleLandPurchase(mira, system, buyLand(2));

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
        expect(system).toEqual(createSystem({ land: 1 }));
    });

    it("fails without changes for a non-positive or fractional number of units", () => {
        for (const units of [0, -1, 1.5]) {
            const mira = createMira();
            const system = createSystem();

            const result = settleLandPurchase(mira, system, buyLand(units));

            expect(result.executed).toBe(false);
            expect(mira).toEqual(createMira());
            expect(system).toEqual(createSystem());
        }
    });
});
