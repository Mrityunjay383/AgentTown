import { describe, expect, it } from "vitest";
import { buyFoodFromTown } from "../../../src/rules/town/buyFood.js";
import type { Agent, SystemState } from "../../../src/types/world.js";

function createCora(overrides: Partial<Agent> = {}): Agent {
    return {
        id: "agent-cora",
        name: "Cora",
        goal: "ACCUMULATE_FOOD",
        cash: 100,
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
        buysFoodAt: 2.5,
        sellsFoodAt: 3,
        sellsLandAt: 250,
        ...overrides,
    };
}

function buy(quantity: number) {
    return { type: "BUY_FROM_SYSTEM" as const, agentId: "agent-cora", quantity };
}

describe("system purchase", () => {
    it("moves cash to the system and food to the agent at the sell price", () => {
        const cora = createCora();
        const system = createSystem();

        const result = buyFoodFromTown(cora, system, buy(4));

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(12);
        expect(cora.cash).toBe(88);
        expect(cora.inventory.food).toBe(14);
        expect(system.cash).toBe(1_012);
        expect(system.food).toBe(496);
    });

    it("never creates or destroys cash or food", () => {
        const cora = createCora();
        const system = createSystem();

        buyFoodFromTown(cora, system, buy(7));

        expect(cora.cash + system.cash).toBe(1_100);
        expect(cora.inventory.food + system.food).toBe(510);
    });

    it("cannot spend reserved cash", () => {
        const cora = createCora({ cash: 100, reservedCash: 95 });
        const system = createSystem();

        const result = buyFoodFromTown(cora, system, buy(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 5 available cash");
        expect(cora).toEqual(createCora({ cash: 100, reservedCash: 95 }));
    });

    it("fails without changes when the agent cannot afford it", () => {
        const cora = createCora({ cash: 5 });
        const system = createSystem();

        const result = buyFoodFromTown(cora, system, buy(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 5 available cash");
        expect(cora).toEqual(createCora({ cash: 5 }));
        expect(system).toEqual(createSystem());
    });

    it("fails without changes when the system has too little food", () => {
        const cora = createCora();
        const system = createSystem({ food: 1 });

        const result = buyFoodFromTown(cora, system, buy(2));

        expect(result.executed).toBe(false);
        expect(cora).toEqual(createCora());
        expect(system).toEqual(createSystem({ food: 1 }));
    });

    it("fails without changes for a non-positive quantity", () => {
        const cora = createCora();
        const system = createSystem();

        const result = buyFoodFromTown(cora, system, buy(0));

        expect(result.executed).toBe(false);
        expect(cora).toEqual(createCora());
        expect(system).toEqual(createSystem());
    });
});
