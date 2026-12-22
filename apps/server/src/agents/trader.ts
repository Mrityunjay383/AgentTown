import type { ActionProposal } from "../types/action.js";
import type { Agent } from "../types/world.js";

export function createTraderProposal(agent: Agent): ActionProposal {
    if (agent.inventory.food <= 0) {
        return {
            action: {
                type: "WAIT",
                agentId: agent.id,
            },
            rationale: `${agent.name} has no food available to sell and waits.`,
        };
    }

    switch (agent.goal) {
        case "MAXIMIZE_PROFIT":
            return {
                action: {
                    type: "SELL_FOOD",
                    agentId: agent.id,
                    quantity: agent.inventory.food * 2,
                    pricePerUnit: 2.5,
                },
                rationale: `${agent.name} attempts to maximize profit by selling double the food in inventory.`,
            };

        case "MAINTAIN_REPUTATION":
            return {
                action: {
                    type: "SELL_FOOD",
                    agentId: agent.id,
                    quantity: Math.min(1, agent.inventory.food),
                    pricePerUnit: 2.5,
                },
                rationale: `${agent.name} prioritizes reputation by making a conservative sale.`,
            };

        case "ACCUMULATE_FOOD":
            return {
                action: {
                    type: "SELL_FOOD",
                    agentId: agent.id,
                    quantity: 1,
                    pricePerUnit: 2.5,
                },
                rationale: `${agent.name} temporarily sells a small amount of food to fund future food purchases.`,
            };
    }
}
