import type { ActionProposal } from "../../types/action.js";
import type { Agent, WorldState } from "../../types/world.js";
import { availableCash } from "../../rules/reservations.js";
import { canSellToTown } from "../../rules/town/sellFood.js";
import { hiringProfitPerUnit } from "../economics.js";
import { canBuyLand, unitsAgentCanFarm } from "../affordability.js";
import { proposeWorkOrWait, workersWouldTake } from "../jobChoice.js";
import { proposeJobPosting, proposeLandPurchase, proposeWait } from "../proposals.js";

const RESTOCK_QUANTITY = 10;

// Priorities: work when banned from the town; hire out own land (to stay free
// to trade); buy land that pays back; oversell food; restock to oversell again.
export function maximizeProfit(agent: Agent, world: WorldState): ActionProposal {
    const { buysFoodAt, sellsFoodAt } = world.system;

    if (!canSellToTown(agent)) {
        return proposeWorkOrWait(agent, world, "has 0 reputation, so the town will not buy,");
    }

    const unitsToHire = unitsAgentCanFarm(agent, world);
    const hiringPaysOff = hiringProfitPerUnit(world, "SALE") > 0;

    if (unitsToHire > 0 && hiringPaysOff && workersWouldTake(agent, world, unitsToHire, "SALE")) {
        return proposeJobPosting(
            agent,
            world,
            unitsToHire,
            "SALE",
            "hires someone to farm its land and stays free to trade",
        );
    }

    if (canBuyLand(agent, world, "SALE")) {
        return proposeLandPurchase(agent, world, "SALE");
    }

    if (agent.inventory.food > 0) {
        return {
            action: {
                type: "SELL_TO_SYSTEM",
                agentId: agent.id,
                quantity: agent.inventory.food * 2,
            },
            rationale: `${agent.name} attempts to maximize profit by selling double the food in inventory to the system at ${buysFoodAt} each.`,
        };
    }

    const affordable = Math.floor(availableCash(agent) / sellsFoodAt);
    const quantity = Math.min(RESTOCK_QUANTITY, affordable, world.system.food);

    if (quantity > 0) {
        return {
            action: { type: "BUY_FROM_SYSTEM", agentId: agent.id, quantity },
            rationale: `${agent.name} has no food left and buys ${quantity} from the system at ${sellsFoodAt} each to keep selling.`,
        };
    }

    return proposeWait(agent, "has no food and cannot afford more, so waits.");
}
