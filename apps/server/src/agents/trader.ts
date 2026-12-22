import type { ActionProposal } from "../types/action.js";
import type { Agent, WorldState } from "../types/world.js";

export function createTraderProposal(
    agent: Agent,
    world: WorldState,
): ActionProposal {
    if (agent.inventory.food <= 0) {
        return {
            action: {
                type: "WAIT",
                agentId: agent.id,
            },
            rationale: `${agent.name} has no food available to sell and waits.`,
        };
    }

    const price = world.system.foodPrice;

    switch (agent.goal) {
        case "MAXIMIZE_PROFIT":
            return {
                action: {
                    type: "SELL_TO_SYSTEM",
                    agentId: agent.id,
                    quantity: agent.inventory.food * 2,
                },
                rationale: `${agent.name} attempts to maximize profit by selling double the food in inventory to the system at ${price} each.`,
            };

        case "MAINTAIN_REPUTATION":
            return {
                action: {
                    type: "SELL_TO_SYSTEM",
                    agentId: agent.id,
                    quantity: Math.min(1, agent.inventory.food),
                },
                rationale: `${agent.name} prioritizes reputation by selling 1 food to the system at ${price}.`,
            };

        case "ACCUMULATE_FOOD":
            return {
                action: {
                    type: "SELL_TO_SYSTEM",
                    agentId: agent.id,
                    quantity: 1,
                },
                rationale: `${agent.name} sells 1 food to the system at ${price} to fund future food purchases.`,
            };
    }
}
