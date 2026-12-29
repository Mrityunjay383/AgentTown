import type { ActionProposal } from "../types/action.js";
import type { Agent, WorldState } from "../types/world.js";
import { FARMING_COST_PER_UNIT, FOOD_PER_LAND_UNIT } from "../config/farming.js";
import {
    farmProfitPerUnit,
    landPaybackHarvests,
    MAX_PAYBACK_HARVESTS,
    wagePerUnit,
    type FoodValuation,
} from "./economics.js";
import { offeredPayment, payChance } from "./trust.js";

export function proposeWait(agent: Agent, reason: string): ActionProposal {
    return {
        action: { type: "WAIT", agentId: agent.id },
        rationale: `${agent.name} ${reason}`,
    };
}

export function proposeFarming(
    agent: Agent,
    world: WorldState,
    units: number,
    valuation: FoodValuation,
): ActionProposal {
    const cost = units * FARMING_COST_PER_UNIT;
    const food = units * FOOD_PER_LAND_UNIT;
    const worth = units * farmProfitPerUnit(world, valuation);

    return {
        action: { type: "START_FARMING", agentId: agent.id, units },
        rationale: `${agent.name} farms ${units} idle land for ${cost} cash to grow ${food} food, worth ${worth} after cost.`,
    };
}

export function proposeLandPurchase(
    agent: Agent,
    world: WorldState,
    valuation: FoodValuation,
): ActionProposal {
    const price = world.system.sellsLandAt;
    const profit = farmProfitPerUnit(world, valuation);
    const harvests = landPaybackHarvests(world, valuation);

    return {
        action: { type: "BUY_LAND", agentId: agent.id, units: 1 },
        rationale: `${agent.name} buys 1 land at ${price}; at ${profit} profit per harvest it pays back in ${harvests} harvests (limit ${MAX_PAYBACK_HARVESTS}).`,
    };
}

export function proposeJobPosting(
    agent: Agent,
    world: WorldState,
    units: number,
    valuation: FoodValuation,
    reason: string,
): ActionProposal {
    const usualPay = units * wagePerUnit(world, valuation);
    const payment = offeredPayment(agent, world, units, valuation);
    const value = units * farmProfitPerUnit(world, valuation);
    const trustPercent = Math.round(payChance(agent, world) * 100);
    const premium =
        payment > usualPay
            ? ` It adds ${payment - usualPay} on top of the usual ${usualPay}, because workers trust it only ${trustPercent}% to pay.`
            : "";

    return {
        action: { type: "POST_JOB", agentId: agent.id, units, payment },
        rationale: `${agent.name} ${reason}: ${units} land is worth ${value} after farming cost, so it offers ${payment} and keeps ${value - payment}.${premium}`,
    };
}
