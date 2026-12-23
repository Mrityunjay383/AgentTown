import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/engine/initialWorld.js";
import { decideAction } from "../src/agents/brain.js";
import type { AgentGoal } from "../src/types/world.js";

function setup(goal: AgentGoal, food: number, cash = 100) {
    const world = createInitialWorld();
    const agent = world.agents[0];
    agent.goal = goal;
    agent.inventory.food = food;
    agent.cash = cash;
    return { world, agent };
}

describe("agent brain", () => {
    describe("MAXIMIZE_PROFIT", () => {
        it("oversells to the system when it has food", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "SELL_TO_SYSTEM",
                agentId: "agent-mira",
                quantity: 20,
            });
            expect(proposal.rationale).toBe(
                "Mira attempts to maximize profit by selling double the food in inventory to the system at 3 each.",
            );
        });

        it("restocks from the system when out of food", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_FROM_SYSTEM",
                agentId: "agent-mira",
                quantity: 10,
            });
        });

        it("restocks only what it can afford", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0, 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({
                type: "BUY_FROM_SYSTEM",
                quantity: 3,
            });
        });

        it("waits when it has no food and cannot afford any", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0, 2);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
        });
    });

    describe("with 0 reputation", () => {
        it("a profit seeker waits instead of selling", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
            agent.reputation = 0;

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
            expect(proposal.rationale).toBe(
                "Mira has 0 reputation, so the town will not buy, and waits.",
            );
        });

        it("a profit seeker does not restock food it cannot sell", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("a reputation keeper waits instead of selling", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 10);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("a food accumulator still farms and buys, since it never sells", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("BUY_LAND");
        });
    });

    describe("MAINTAIN_REPUTATION", () => {
        it("sells 1 food honestly when it has food", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "SELL_TO_SYSTEM",
                agentId: "agent-mira",
                quantity: 1,
            });
        });

        it("waits instead of buying at a loss when out of food", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
            expect(proposal.rationale).toBe(
                "Mira has no food, and buying from the system at 3 to sell back at 3 would not make a profit, so waits.",
            );
        });
    });

    describe("ACCUMULATE_FOOD", () => {
        it("buys 1 land when it owns none and can afford land plus a planting", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 260);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_LAND",
                agentId: "agent-mira",
                units: 1,
            });
        });

        it("farms its idle land, up to 3 units", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.land = 5;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "START_FARMING",
                agentId: "agent-mira",
                units: 3,
            });
            expect(proposal.rationale).toBe(
                "Mira farms 3 idle land for 30 cash to grow 60 food.",
            );
        });

        it("farms only as many units as it can pay for", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 25);
            agent.land = 3;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({ type: "START_FARMING", units: 2 });
        });

        it("buys 1 food per tick when it cannot afford land", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_FROM_SYSTEM",
                agentId: "agent-mira",
                quantity: 1,
            });
        });

        it("waits when it cannot afford food", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 2);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
        });
    });

    it("reads the prices the system is quoting", () => {
        const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
        world.system.buysFoodAt = 4;

        const proposal = decideAction(agent, world);

        expect(proposal.rationale).toContain("at 4 each");
    });

    it("does not change the agent it is deciding for", () => {
        const { world, agent } = setup("MAXIMIZE_PROFIT", 10);

        decideAction(agent, world);

        expect(agent.cash).toBe(100);
        expect(agent.inventory.food).toBe(10);
    });
});
