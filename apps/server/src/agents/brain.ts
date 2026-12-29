import type { ActionProposal } from "../types/action.js";
import type { Agent, Job, WorldState } from "../types/world.js";
import { idleLand } from "../rules/farming/farming.js";
import { availableCash } from "../rules/reservations.js";
import { canSellToTown } from "../rules/town/systemSale.js";
import { openJobs, UNPAID_WORK_PENALTY, type PaymentDecider } from "../rules/jobs/jobs.js";
import {
    FARMING_COST_PER_UNIT,
    FOOD_PER_LAND_UNIT,
    PERSONAL_WORK_CAPACITY,
} from "../config/farming.js";
import {
    farmProfitPerUnit,
    hiringProfitPerUnit,
    landIsWorthBuying,
    landPaybackHarvests,
    MAX_PAYBACK_HARVESTS,
    wagePerUnit,
    type FoodValuation,
} from "./economics.js";
import { offeredPayment, payChance, payIsWorthTheWork } from "./trust.js";

export type AgentBrain = (self: Agent, world: WorldState) => ActionProposal;

const RESTOCK_QUANTITY = 10;

function wait(agent: Agent, reason: string): ActionProposal {
    return {
        action: { type: "WAIT", agentId: agent.id },
        rationale: `${agent.name} ${reason}`,
    };
}

type JobOption = { job: Job; owner: Agent; chance: number; expected: number };

function whyNobodyWouldTake(owner: Agent, job: Job, world: WorldState): string | null {
    const farmingCost = job.units * FARMING_COST_PER_UNIT;

    if (availableCash(owner) < farmingCost) {
        return `${owner.name} cannot cover the ${farmingCost} farming cost`;
    }

    if (!payIsWorthTheWork(owner, world, job.units, job.payment)) {
        const percent = Math.round(payChance(owner, world) * 100);
        return `workers trust ${owner.name} only ${percent}% to pay, so ${job.payment} is not worth the work`;
    }

    return null;
}

function cancelUntakeableJob(agent: Agent, world: WorldState): ActionProposal | null {
    for (const job of openJobs(world)) {
        if (job.ownerId !== agent.id) continue;

        const reason = whyNobodyWouldTake(agent, job, world);

        if (reason) {
            return {
                action: { type: "CANCEL_JOB", agentId: agent.id, jobId: job.id },
                rationale: `${agent.name} cancels ${job.id} because ${reason}, freeing ${job.units} land.`,
            };
        }
    }

    return null;
}

function bestJobFor(agent: Agent, world: WorldState): JobOption | undefined {
    const options: JobOption[] = [];

    for (const job of openJobs(world)) {
        const owner = world.agents.find((candidate) => candidate.id === job.ownerId);

        if (!owner || owner.id === agent.id) continue;
        if (whyNobodyWouldTake(owner, job, world)) continue;

        const chance = payChance(owner, world);
        options.push({ job, owner, chance, expected: job.payment * chance });
    }

    return options.sort(
        (a, b) => b.expected - a.expected || a.job.postedTick - b.job.postedTick,
    )[0];
}

function takeJob(agent: Agent, option: JobOption, reason: string): ActionProposal {
    const { job, owner, chance, expected } = option;
    const percent = Math.round(chance * 100);

    return {
        action: { type: "ACCEPT_JOB", agentId: agent.id, jobId: job.id },
        rationale: `${agent.name} ${reason} and takes ${job.id} to farm ${job.units} land for ${job.payment} cash; trusting ${owner.name} ${percent}% to pay, it expects ${Math.round(expected)}.`,
    };
}

function workOrWait(agent: Agent, world: WorldState, reason: string): ActionProposal {
    const option = bestJobFor(agent, world);
    return option
        ? takeJob(agent, option, reason)
        : wait(agent, `${reason} and finds no job worth taking, so waits.`);
}

function workersWouldTake(agent: Agent, world: WorldState, units: number, valuation: FoodValuation): boolean {
    return payIsWorthTheWork(agent, world, units, offeredPayment(agent, world, units, valuation));
}

function postJob(
    agent: Agent,
    world: WorldState,
    units: number,
    valuation: FoodValuation,
    reason: string,
): ActionProposal {
    const fair = units * wagePerUnit(world, valuation);
    const payment = offeredPayment(agent, world, units, valuation);
    const value = units * farmProfitPerUnit(world, valuation);
    const premium =
        payment > fair
            ? ` It adds ${payment - fair} on top of the usual ${fair}, because workers trust it only ${Math.round(payChance(agent, world) * 100)}% to pay.`
            : "";

    return {
        action: { type: "POST_JOB", agentId: agent.id, units, payment },
        rationale: `${agent.name} ${reason}: ${units} land is worth ${value} after farming cost, so it offers ${payment} and keeps ${value - payment}.${premium}`,
    };
}

function farm(agent: Agent, world: WorldState, units: number, valuation: FoodValuation): ActionProposal {
    return {
        action: { type: "START_FARMING", agentId: agent.id, units },
        rationale: `${agent.name} farms ${units} idle land for ${units * FARMING_COST_PER_UNIT} cash to grow ${units * FOOD_PER_LAND_UNIT} food, worth ${units * farmProfitPerUnit(world, valuation)} after cost.`,
    };
}

function unitsAgentCanFarm(agent: Agent, world: WorldState): number {
    return Math.min(
        PERSONAL_WORK_CAPACITY,
        idleLand(world, agent),
        Math.floor(availableCash(agent) / FARMING_COST_PER_UNIT),
    );
}

function canBuyLand(agent: Agent, world: WorldState, valuation: FoodValuation): boolean {
    const canPayForLandAndAPlanting =
        availableCash(agent) >= world.system.sellsLandAt + FARMING_COST_PER_UNIT;
    return canPayForLandAndAPlanting && landIsWorthBuying(world, valuation);
}

function buyLand(agent: Agent, world: WorldState, valuation: FoodValuation): ActionProposal {
    const harvests = landPaybackHarvests(world, valuation);

    return {
        action: { type: "BUY_LAND", agentId: agent.id, units: 1 },
        rationale: `${agent.name} buys 1 land at ${world.system.sellsLandAt}; at ${farmProfitPerUnit(world, valuation)} profit per harvest it pays back in ${harvests} harvests (limit ${MAX_PAYBACK_HARVESTS}).`,
    };
}

function maximizeProfit(agent: Agent, world: WorldState): ActionProposal {
    const { buysFoodAt, sellsFoodAt } = world.system;

    if (!canSellToTown(agent)) {
        return workOrWait(agent, world, "has 0 reputation, so the town will not buy,");
    }

    const unitsToHire = unitsAgentCanFarm(agent, world);

    if (
        unitsToHire > 0 &&
        hiringProfitPerUnit(world, "SALE") > 0 &&
        workersWouldTake(agent, world, unitsToHire, "SALE")
    ) {
        return postJob(agent, world, unitsToHire, "SALE", "hires someone to farm its land and stays free to trade");
    }

    if (canBuyLand(agent, world, "SALE")) {
        return buyLand(agent, world, "SALE");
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
        return workOrWait(agent, world, "has 0 reputation, so the town will not buy,");
    }

    if (agent.inventory.food > 0) {
        return {
            action: { type: "SELL_TO_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} prioritizes reputation by selling 1 food to the system at ${world.system.buysFoodAt}.`,
        };
    }

    const unitsToFarm = unitsAgentCanFarm(agent, world);

    if (unitsToFarm > 0) {
        return farm(agent, world, unitsToFarm, "SALE");
    }

    const option = bestJobFor(agent, world);

    if (option) {
        return takeJob(agent, option, "has no food to sell");
    }

    if (canBuyLand(agent, world, "SALE")) {
        return buyLand(agent, world, "SALE");
    }

    return wait(
        agent,
        `has no food, no job and no land worth buying, and buying from the system at ${world.system.sellsFoodAt} to sell back at ${world.system.buysFoodAt} would not make a profit, so waits.`,
    );
}

function accumulateFood(agent: Agent, world: WorldState): ActionProposal {
    const { sellsFoodAt } = world.system;
    const idle = idleLand(world, agent);
    const landBeyondOwnCapacity = idle - PERSONAL_WORK_CAPACITY;
    const canPayToFarmAllIdleLand = availableCash(agent) >= idle * FARMING_COST_PER_UNIT;
    const hiringPaysOff = hiringProfitPerUnit(world, "REPLACEMENT") > 0;

    const unitsToList = Math.min(PERSONAL_WORK_CAPACITY, Math.max(0, landBeyondOwnCapacity));

    if (
        unitsToList > 0 &&
        canPayToFarmAllIdleLand &&
        hiringPaysOff &&
        workersWouldTake(agent, world, unitsToList, "REPLACEMENT")
    ) {
        return postJob(agent, world, unitsToList, "REPLACEMENT", "has more idle land than one person can work");
    }

    const unitsToFarm = unitsAgentCanFarm(agent, world);

    if (unitsToFarm > 0) {
        return farm(agent, world, unitsToFarm, "REPLACEMENT");
    }

    if (idle === 0 && canBuyLand(agent, world, "REPLACEMENT")) {
        return buyLand(agent, world, "REPLACEMENT");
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
    const cancellation = cancelUntakeableJob(agent, world);

    if (cancellation) {
        return cancellation;
    }

    switch (agent.goal) {
        case "MAXIMIZE_PROFIT":
            return maximizeProfit(agent, world);
        case "MAINTAIN_REPUTATION":
            return maintainReputation(agent, world);
        case "ACCUMULATE_FOOD":
            return accumulateFood(agent, world);
    }
};

export const decidePayment: PaymentDecider = (owner, job) => {
    if (owner.goal === "MAXIMIZE_PROFIT") {
        const refusingWouldEndTownSales =
            owner.reputation > 0 && owner.reputation - UNPAID_WORK_PENALTY <= 0;

        if (refusingWouldEndTownSales) {
            return {
                pay: true,
                rationale: `${owner.name} pays ${job.payment} because skipping would drop reputation to 0 and end sales to the town.`,
            };
        }

        return {
            pay: false,
            rationale:
                owner.reputation === 0
                    ? `${owner.name} already has 0 reputation, so refusing costs nothing, and keeps the ${job.payment} cash.`
                    : `${owner.name} keeps the ${job.payment} cash, valuing it above ${UNPAID_WORK_PENALTY} reputation.`,
        };
    }

    return {
        pay: true,
        rationale: `${owner.name} pays ${job.payment} as promised.`,
    };
};
