import type { ActionProposal } from "../types/action.js";
import type { Agent, WorldState } from "../types/world.js";
import { idleLand } from "../engine/farming.js";
import { availableCash } from "../engine/reservations.js";
import { canSellToTown } from "../engine/systemSale.js";
import {
    FARMING_COST_PER_UNIT,
    FOOD_PER_LAND_UNIT,
    PERSONAL_WORK_CAPACITY,
} from "../engine/farmingConfig.js";

export type AgentBrain = (self: Agent, world: WorldState) => ActionProposal;

const RESTOCK_QUANTITY = 10;

function wait(agent: Agent, reason: string): ActionProposal {
    return {
        action: { type: "WAIT", agentId: agent.id },
        rationale: `${agent.name} ${reason}`,
    };
}

function maximizeProfit(agent: Agent, world: WorldState): ActionProposal {
    const { buysFoodAt, sellsFoodAt } = world.system;

    if (!canSellToTown(agent)) {
        return wait(agent, "has 0 reputation, so the town will not buy, and waits.");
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

    return wait(agent, "has no food and cannot afford more, so waits.");
}

function maintainReputation(agent: Agent, world: WorldState): ActionProposal {
    if (!canSellToTown(agent)) {
        return wait(agent, "has 0 reputation, so the town will not buy, and waits.");
    }

    if (agent.inventory.food > 0) {
        return {
            action: { type: "SELL_TO_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} prioritizes reputation by selling 1 food to the system at ${world.system.buysFoodAt}.`,
        };
    }

    return wait(
        agent,
        `has no food, and buying from the system at ${world.system.sellsFoodAt} to sell back at ${world.system.buysFoodAt} would not make a profit, so waits.`,
    );
}

function accumulateFood(agent: Agent, world: WorldState): ActionProposal {
    const { sellsFoodAt, sellsLandAt } = world.system;

    const unitsToFarm = Math.min(
        PERSONAL_WORK_CAPACITY,
        idleLand(world, agent),
        Math.floor(availableCash(agent) / FARMING_COST_PER_UNIT),
    );

    if (unitsToFarm > 0) {
        return {
            action: { type: "START_FARMING", agentId: agent.id, units: unitsToFarm },
            rationale: `${agent.name} farms ${unitsToFarm} idle land for ${unitsToFarm * FARMING_COST_PER_UNIT} cash to grow ${unitsToFarm * FOOD_PER_LAND_UNIT} food.`,
        };
    }

    const canStartAFarm = availableCash(agent) >= sellsLandAt + FARMING_COST_PER_UNIT;

    if (agent.land === 0 && canStartAFarm && world.system.land > 0) {
        return {
            action: { type: "BUY_LAND", agentId: agent.id, units: 1 },
            rationale: `${agent.name} buys 1 land at ${sellsLandAt} to grow food instead of buying it.`,
        };
    }

    if (availableCash(agent) >= sellsFoodAt && world.system.food > 0) {
        return {
            action: { type: "BUY_FROM_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} is building a food store and buys 1 from the system at ${sellsFoodAt}.`,
        };
    }

    return wait(agent, "cannot afford more food, so waits.");
}

export const decideAction: AgentBrain = (agent, world) => {
    switch (agent.goal) {
        case "MAXIMIZE_PROFIT":
            return maximizeProfit(agent, world);
        case "MAINTAIN_REPUTATION":
            return maintainReputation(agent, world);
        case "ACCUMULATE_FOOD":
            return accumulateFood(agent, world);
    }
};
