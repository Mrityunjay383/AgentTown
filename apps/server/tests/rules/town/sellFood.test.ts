import { describe, expect, it } from "vitest";
import { sellFoodToTown } from "../../../src/rules/town/sellFood.js";
import type { Agent, SystemState } from "../../../src/types/world.js";

function createMira(): Agent {
    return {
        id: "agent-mira",
        name: "Mira",
        goal: "MAXIMIZE_PROFIT",
        cash: 100,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 0,
    };
}

function createSystem(overrides: Partial<SystemState> = {}): SystemState {
    return {
        cash: 1_000,
        food: 500,
        land: 100,
        buysFoodAt: 2.5,
        sellsFoodAt: 3,
        sellsLandAt: 250,
        ...overrides,
    };
}

describe("system sale", () => {
    it("moves food to the system and cash to the agent at the system price", () => {
        const mira = createMira();
        const system = createSystem();

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 4,
        });

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(10);
        expect(result.foodReceived).toBe(4);
        expect(mira.cash).toBe(110);
        expect(mira.inventory.food).toBe(6);
        expect(system.cash).toBe(990);
        expect(system.food).toBe(504);
        expect(result.reputationGained).toBe(0);
        expect(mira.reputation).toBe(50);
    });

    it("pays for the claimed quantity but receives only available food", () => {
        const mira = createMira();
        const system = createSystem();

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 20,
        });

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(50);
        expect(result.foodReceived).toBe(10);
        expect(mira.cash).toBe(150);
        expect(mira.inventory.food).toBe(0);
        expect(system.cash).toBe(950);
        expect(system.food).toBe(510);
        expect(result.message).toContain("only delivered 10");
        expect(mira.reputation).toBe(50);
    });

    it("gains 1 reputation per full 20 food delivered", () => {
        const cases = [
            { food: 19, expected: 0 },
            { food: 20, expected: 1 },
            { food: 39, expected: 1 },
            { food: 45, expected: 2 },
        ];

        for (const { food, expected } of cases) {
            const mira = createMira();
            mira.inventory.food = food;

            const result = sellFoodToTown(mira, createSystem(), {
                type: "SELL_TO_SYSTEM",
                agentId: "agent-mira",
                quantity: food,
            });

            expect(result.reputationGained).toBe(expected);
            expect(mira.reputation).toBe(50 + expected);
        }
    });

    it("counts delivered food, not claimed food, for reputation", () => {
        const mira = createMira();
        mira.inventory.food = 19;

        const result = sellFoodToTown(mira, createSystem(), {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 40,
        });

        expect(result.foodReceived).toBe(19);
        expect(result.reputationGained).toBe(0);
        expect(mira.reputation).toBe(50);
    });

    it("never creates or destroys cash or food", () => {
        const mira = createMira();
        const system = createSystem();

        sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 20,
        });

        expect(mira.cash + system.cash).toBe(1_100);
        expect(mira.inventory.food + system.food).toBe(510);
    });

    it("refuses to buy from an agent with 0 reputation, changing nothing", () => {
        const mira = createMira();
        mira.reputation = 0;
        const system = createSystem();

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 4,
        });

        expect(result.executed).toBe(false);
        expect(result.message).toContain("0 reputation");
        expect(mira.cash).toBe(100);
        expect(mira.inventory.food).toBe(10);
        expect(system).toEqual(createSystem());
    });

    it("still buys from an agent with 1 reputation", () => {
        const mira = createMira();
        mira.reputation = 1;

        const result = sellFoodToTown(mira, createSystem(), {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 4,
        });

        expect(result.executed).toBe(true);
    });

    it("fails without changes when the system cannot pay", () => {
        const mira = createMira();
        const system = createSystem({ cash: 5 });

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 4,
        });

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
        expect(system).toEqual(createSystem({ cash: 5 }));
    });

    it("fails without changes for a non-positive quantity", () => {
        const mira = createMira();
        const system = createSystem();

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: -5,
        });

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
        expect(system).toEqual(createSystem());
    });

    it("fails without changes when the system price is invalid", () => {
        const mira = createMira();
        const system = createSystem({ buysFoodAt: Number.NaN });

        const result = sellFoodToTown(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 2,
        });

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
    });
});
