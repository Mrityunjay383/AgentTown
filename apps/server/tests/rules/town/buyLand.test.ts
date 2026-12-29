import { describe, expect, it } from "vitest";
import { buyLandFromTown } from "../../../src/rules/town/buyLand.js";
import type { Agent, TownState } from "../../../src/types/world.js";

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

function createTown(overrides: Partial<TownState> = {}): TownState {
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
    it("moves land to the agent and cash to the town at the land price", () => {
        const mira = createMira();
        const town = createTown();

        const result = buyLandFromTown(mira, town, buyLand(2));

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(500);
        expect(result.landReceived).toBe(2);
        expect(mira.cash).toBe(100);
        expect(mira.land).toBe(2);
        expect(town.cash).toBe(1_500);
        expect(town.land).toBe(98);
    });

    it("never creates or destroys cash or land", () => {
        const mira = createMira();
        const town = createTown();

        buyLandFromTown(mira, town, buyLand(1));

        expect(mira.cash + town.cash).toBe(1_600);
        expect(mira.land + town.land).toBe(100);
    });

    it("cannot spend reserved cash", () => {
        const mira = createMira({ cash: 600, reservedCash: 400 });
        const town = createTown();

        const result = buyLandFromTown(mira, town, buyLand(1));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 200 available cash");
        expect(mira).toEqual(createMira({ cash: 600, reservedCash: 400 }));
        expect(town).toEqual(createTown());
    });

    it("fails without changes when the agent cannot afford it", () => {
        const mira = createMira({ cash: 499 });
        const town = createTown();

        const result = buyLandFromTown(mira, town, buyLand(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 499 available cash");
        expect(mira).toEqual(createMira({ cash: 499 }));
        expect(town).toEqual(createTown());
    });

    it("fails without changes when the town has too little land", () => {
        const mira = createMira();
        const town = createTown({ land: 1 });

        const result = buyLandFromTown(mira, town, buyLand(2));

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
        expect(town).toEqual(createTown({ land: 1 }));
    });

    it("fails without changes for a non-positive or fractional number of units", () => {
        for (const units of [0, -1, 1.5]) {
            const mira = createMira();
            const town = createTown();

            const result = buyLandFromTown(mira, town, buyLand(units));

            expect(result.executed).toBe(false);
            expect(mira).toEqual(createMira());
            expect(town).toEqual(createTown());
        }
    });
});
