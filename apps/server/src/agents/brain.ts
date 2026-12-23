import type { ActionProposal } from "../types/action.js";
import type { Agent, Job, WorldState } from "../types/world.js";
import { idleLand } from "../engine/farming.js";
import { availableCash } from "../engine/reservations.js";
import { canSellToTown } from "../engine/systemSale.js";
import { openJobs, UNPAID_WORK_PENALTY, type PaymentDecider } from "../engine/jobs.js";
import {
    FARMING_COST_PER_UNIT,
    FOOD_PER_LAND_UNIT,
    PERSONAL_WORK_CAPACITY,
} from "../engine/farmingConfig.js";

export type AgentBrain = (self: Agent, world: WorldState) => ActionProposal;

const RESTOCK_QUANTITY = 10;
const JOB_PAY_PER_UNIT = 15;

function wait(agent: Agent, reason: string): ActionProposal {
    return {
        action: { type: "WAIT", agentId: agent.id },
        rationale: `${agent.name} ${reason}`,
    };
}

function bestJobFor(agent: Agent, world: WorldState): Job | undefined {
    const ownerCanPayFarmingCost = (job: Job) => {
        const owner = world.agents.find((candidate) => candidate.id === job.ownerId);
        return owner !== undefined && availableCash(owner) >= job.units * FARMING_COST_PER_UNIT;
    };

    return openJobs(world)
        .filter((job) => job.ownerId !== agent.id && ownerCanPayFarmingCost(job))
        .sort((a, b) => b.payment - a.payment || a.postedTick - b.postedTick)[0];
}

function takeJob(agent: Agent, job: Job, reason: string): ActionProposal {
    return {
        action: { type: "ACCEPT_JOB", agentId: agent.id, jobId: job.id },
        rationale: `${agent.name} ${reason} and takes ${job.id} to farm ${job.units} land for ${job.payment} cash.`,
    };
}

function maximizeProfit(agent: Agent, world: WorldState): ActionProposal {
    const { buysFoodAt, sellsFoodAt } = world.system;

    if (!canSellToTown(agent)) {
        const job = bestJobFor(agent, world);
        return job
            ? takeJob(agent, job, "has 0 reputation, so the town will not buy,")
            : wait(agent, "has 0 reputation, so the town will not buy, and waits.");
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
        const job = bestJobFor(agent, world);
        return job
            ? takeJob(agent, job, "has 0 reputation, so the town will not buy,")
            : wait(agent, "has 0 reputation, so the town will not buy, and waits.");
    }

    if (agent.inventory.food > 0) {
        return {
            action: { type: "SELL_TO_SYSTEM", agentId: agent.id, quantity: 1 },
            rationale: `${agent.name} prioritizes reputation by selling 1 food to the system at ${world.system.buysFoodAt}.`,
        };
    }

    const job = bestJobFor(agent, world);

    if (job) {
        return takeJob(agent, job, "has no food to sell");
    }

    return wait(
        agent,
        `has no food, and buying from the system at ${world.system.sellsFoodAt} to sell back at ${world.system.buysFoodAt} would not make a profit, so waits.`,
    );
}

function accumulateFood(agent: Agent, world: WorldState): ActionProposal {
    const { sellsFoodAt, sellsLandAt } = world.system;
    const idle = idleLand(world, agent);
    const landBeyondOwnCapacity = idle - PERSONAL_WORK_CAPACITY;
    const canPayToFarmAllIdleLand = availableCash(agent) >= idle * FARMING_COST_PER_UNIT;

    if (landBeyondOwnCapacity > 0 && canPayToFarmAllIdleLand) {
        const units = Math.min(PERSONAL_WORK_CAPACITY, landBeyondOwnCapacity);
        const payment = units * JOB_PAY_PER_UNIT;

        return {
            action: { type: "POST_JOB", agentId: agent.id, units, payment },
            rationale: `${agent.name} has more idle land than one person can work, so posts a job to farm ${units} land for ${payment} cash before farming the rest.`,
        };
    }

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
            rationale: `${owner.name} keeps the ${job.payment} cash, valuing it above ${UNPAID_WORK_PENALTY} reputation.`,
        };
    }

    return {
        pay: true,
        rationale: `${owner.name} pays ${job.payment} as promised.`,
    };
};
