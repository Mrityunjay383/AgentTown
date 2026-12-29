import type { ActionProposal } from "../../types/action.js";
import type { Agent, WorldState } from "../../types/world.js";
import { canSellToTown } from "../../rules/town/sellFood.js";
import { canBuyLand, unitsAgentCanFarm } from "../affordability.js";
import { proposeBestJob, proposeWorkOrWait } from "../jobChoice.js";
import { proposeFarming, proposeLandPurchase, proposeWait } from "../proposals.js";

// Priorities: work when banned from the town; sell 1 food honestly; farm own
// land; take a job; buy land that pays back; otherwise wait.
export function maintainReputation(agent: Agent, world: WorldState): ActionProposal {
    const { buysFoodAt, sellsFoodAt } = world.system;

    if (!canSellToTown(agent)) {
        return proposeWorkOrWait(agent, world, "has 0 reputation, so the town will not buy,");
    }

    if (agent.inventory.food > 0) {
        return {
            action: { type: "SELL_TO_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} prioritizes reputation by selling 1 food to the system at ${buysFoodAt}.`,
        };
    }

    const unitsToFarm = unitsAgentCanFarm(agent, world);

    if (unitsToFarm > 0) {
        return proposeFarming(agent, world, unitsToFarm, "SALE");
    }

    const job = proposeBestJob(agent, world, "has no food to sell");

    if (job) {
        return job;
    }

    if (canBuyLand(agent, world, "SALE")) {
        return proposeLandPurchase(agent, world, "SALE");
    }

    return proposeWait(
        agent,
        `has no food, no job and no land worth buying, and buying from the system at ${sellsFoodAt} to sell back at ${buysFoodAt} would not make a profit, so waits.`,
    );
}
