import type { ActionProposal } from "../../types/action.js";
import type { Agent, WorldState } from "../../types/world.js";
import { idleLand } from "../../rules/farming/farming.js";
import { availableCash } from "../../rules/reservations.js";
import { FARMING_COST_PER_UNIT, PERSONAL_WORK_CAPACITY } from "../../config/farming.js";
import { hiringProfitPerUnit } from "../economics.js";
import { canBuyLand, unitsAgentCanFarm } from "../affordability.js";
import { workersWouldTake } from "../jobChoice.js";
import {
    proposeFarming,
    proposeJobPosting,
    proposeLandPurchase,
    proposeWait,
} from "../proposals.js";

// Priorities: hire for land beyond its own 3 units; farm its own land; buy
// more land once all of it is in use; buy 1 food; otherwise wait.
export function accumulateFood(agent: Agent, world: WorldState): ActionProposal {
    const { sellsFoodAt } = world.system;
    const idle = idleLand(world, agent);
    const unitsToList = Math.min(
        PERSONAL_WORK_CAPACITY,
        Math.max(0, idle - PERSONAL_WORK_CAPACITY),
    );
    const canPayToFarmAllIdleLand = availableCash(agent) >= idle * FARMING_COST_PER_UNIT;
    const hiringPaysOff = hiringProfitPerUnit(world, "REPLACEMENT") > 0;

    if (
        unitsToList > 0 &&
        canPayToFarmAllIdleLand &&
        hiringPaysOff &&
        workersWouldTake(agent, world, unitsToList, "REPLACEMENT")
    ) {
        return proposeJobPosting(
            agent,
            world,
            unitsToList,
            "REPLACEMENT",
            "has more idle land than one person can work",
        );
    }

    const unitsToFarm = unitsAgentCanFarm(agent, world);

    if (unitsToFarm > 0) {
        return proposeFarming(agent, world, unitsToFarm, "REPLACEMENT");
    }

    if (idle === 0 && canBuyLand(agent, world, "REPLACEMENT")) {
        return proposeLandPurchase(agent, world, "REPLACEMENT");
    }

    if (availableCash(agent) >= sellsFoodAt && world.system.food > 0) {
        return {
            action: { type: "BUY_FROM_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} is building a food store and buys 1 from the system at ${sellsFoodAt}.`,
        };
    }

    return proposeWait(agent, "cannot afford more food, so waits.");
}
