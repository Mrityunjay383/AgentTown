import { describe, expect, it } from "vitest";
import { buyFoodFromTown } from "../../../src/rules/town/buyFood.js";
import type { Agent, TownState } from "../../../src/types/world.js";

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

function createTown(overrides: Partial<TownState> = {}): TownState {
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
    return { type: "BUY_FROM_TOWN" as const, agentId: "agent-cora", quantity };
}

describe("town purchase", () => {
    it("moves cash to the town and food to the agent at the sell price", () => {
        const cora = createCora();
        const town = createTown();

        const result = buyFoodFromTown(cora, town, buy(4));

        expect(result.executed).toBe(true);
        expect(result.cashPaid).toBe(12);
        expect(cora.cash).toBe(88);
        expect(cora.inventory.food).toBe(14);
        expect(town.cash).toBe(1_012);
        expect(town.food).toBe(496);
    });

    it("never creates or destroys cash or food", () => {
        const cora = createCora();
        const town = createTown();

        buyFoodFromTown(cora, town, buy(7));

        expect(cora.cash + town.cash).toBe(1_100);
        expect(cora.inventory.food + town.food).toBe(510);
    });

    it("cannot spend reserved cash", () => {
        const cora = createCora({ cash: 100, reservedCash: 95 });
        const town = createTown();

        const result = buyFoodFromTown(cora, town, buy(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 5 available cash");
        expect(cora).toEqual(createCora({ cash: 100, reservedCash: 95 }));
    });

    it("fails without changes when the agent cannot afford it", () => {
        const cora = createCora({ cash: 5 });
        const town = createTown();

        const result = buyFoodFromTown(cora, town, buy(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("has 5 available cash");
        expect(cora).toEqual(createCora({ cash: 5 }));
        expect(town).toEqual(createTown());
    });

    it("fails without changes when the town has too little food", () => {
        const cora = createCora();
        const town = createTown({ food: 1 });

        const result = buyFoodFromTown(cora, town, buy(2));

        expect(result.executed).toBe(false);
        expect(cora).toEqual(createCora());
        expect(town).toEqual(createTown({ food: 1 }));
    });

    it("fails without changes for a non-positive quantity", () => {
        const cora = createCora();
        const town = createTown();

        const result = buyFoodFromTown(cora, town, buy(0));

        expect(result.executed).toBe(false);
        expect(cora).toEqual(createCora());
        expect(town).toEqual(createTown());
    });
});
