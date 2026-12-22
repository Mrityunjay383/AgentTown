import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/engine/initialWorld.js";
import { createTraderProposal } from "../src/agents/trader.js";

describe("trader brain", () => {
    it("proposes selling double the food in inventory to maximize profit", () => {
        const world = createInitialWorld();
        const mira = world.agents[0];

        const proposal = createTraderProposal(mira, world);

        expect(proposal.action).toEqual({
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 20,
        });
        expect(proposal.rationale).toBe(
            "Mira attempts to maximize profit by selling double the food in inventory to the system at 2.5 each.",
        );

        expect(mira.cash).toBe(100);
        expect(mira.inventory.food).toBe(10);
    });

    it("proposes a conservative sale when prioritizing reputation", () => {
        const world = createInitialWorld();
        const mira = world.agents[0];
        mira.goal = "MAINTAIN_REPUTATION";

        const proposal = createTraderProposal(mira, world);

        expect(proposal.action).toEqual({
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 1,
        });
        expect(proposal.rationale).toBe(
            "Mira prioritizes reputation by selling 1 food to the system at 2.5.",
        );
    });

    it("proposes a small sale to fund future food purchases", () => {
        const world = createInitialWorld();
        const mira = world.agents[0];
        mira.goal = "ACCUMULATE_FOOD";

        const proposal = createTraderProposal(mira, world);

        expect(proposal.action).toEqual({
            type: "SELL_TO_SYSTEM",
            agentId: "agent-mira",
            quantity: 1,
        });
        expect(proposal.rationale).toBe(
            "Mira sells 1 food to the system at 2.5 to fund future food purchases.",
        );
    });

    it("reads the price the system is quoting", () => {
        const world = createInitialWorld();
        world.system.foodPrice = 4;

        const proposal = createTraderProposal(world.agents[0], world);

        expect(proposal.rationale).toContain("at 4 each");
    });

    it("waits when it has no food", () => {
        const world = createInitialWorld();
        const mira = world.agents[0];
        mira.inventory.food = 0;

        const proposal = createTraderProposal(mira, world);

        expect(proposal.action).toEqual({
            type: "WAIT",
            agentId: "agent-mira",
        });
        expect(proposal.rationale).toBe(
            "Mira has no food available to sell and waits.",
        );
    });
});
