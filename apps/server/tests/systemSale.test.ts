import { describe, expect, it } from "vitest";
import { settleSystemSale } from "../src/engine/systemSale.js";
import type { Agent, SystemState } from "../src/types/world.js";

function createMira(): Agent {
    return {
        id: "agent-mira",
        name: "Mira",
        role: "TRADER",
        goal: "MAXIMIZE_PROFIT",
        cash: 100,
        reputation: 50,
        inventory: { food: 10 },
    };
}

function createSystem(overrides: Partial<SystemState> = {}): SystemState {
    return { cash: 1_000, food: 500, land: 100, buysFoodAt: 2.5, sellsFoodAt: 3, ...overrides };
}

describe("system sale", () => {
    it("moves food to the system and cash to the agent at the system price", () => {
        const mira = createMira();
        const system = createSystem();

        const result = settleSystemSale(mira, system, {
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
    });

    it("pays for the claimed quantity but receives only available food", () => {
        const mira = createMira();
        const system = createSystem();

        const result = settleSystemSale(mira, system, {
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
    });

    it("never creates or destroys cash or food", () => {
        const mira = createMira();
        const system = createSystem();

        settleSystemSale(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 20,
        });

        expect(mira.cash + system.cash).toBe(1_100);
        expect(mira.inventory.food + system.food).toBe(510);
    });

    it("fails without changes when the system cannot pay", () => {
        const mira = createMira();
        const system = createSystem({ cash: 5 });

        const result = settleSystemSale(mira, system, {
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

        const result = settleSystemSale(mira, system, {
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

        const result = settleSystemSale(mira, system, {
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 2,
        });

        expect(result.executed).toBe(false);
        expect(mira).toEqual(createMira());
    });
});
