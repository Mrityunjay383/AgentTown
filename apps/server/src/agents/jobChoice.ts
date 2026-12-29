import type { ActionProposal } from "../types/action.js";
import type { Agent, Job, WorldState } from "../types/world.js";
import { openJobs } from "../rules/jobs/jobs.js";
import { availableCash } from "../rules/reservations.js";
import { FARMING_COST_PER_UNIT } from "../config/farming.js";
import type { FoodValuation } from "./economics.js";
import { offeredPayment, payChance, payIsWorthTheWork } from "./trust.js";
import { proposeWait } from "./proposals.js";

// Workers and owners judge a job by the same rule, so an owner can predict
// whether anyone will take its job before posting it, and cancel it when not.

interface JobOption {
    job: Job;
    owner: Agent;
    chance: number;
    expected: number;
}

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

export function workersWouldTake(
    owner: Agent,
    world: WorldState,
    units: number,
    valuation: FoodValuation,
): boolean {
    const payment = offeredPayment(owner, world, units, valuation);
    return payIsWorthTheWork(owner, world, units, payment);
}

export function proposeCancellingUntakeableJob(
    agent: Agent,
    world: WorldState,
): ActionProposal | null {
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

    const byExpectedPayThenOldest = (a: JobOption, b: JobOption) =>
        b.expected - a.expected || a.job.postedTick - b.job.postedTick;

    return options.sort(byExpectedPayThenOldest)[0];
}

function proposeTakingJob(agent: Agent, option: JobOption, reason: string): ActionProposal {
    const { job, owner, chance, expected } = option;
    const percent = Math.round(chance * 100);

    return {
        action: { type: "ACCEPT_JOB", agentId: agent.id, jobId: job.id },
        rationale: `${agent.name} ${reason} and takes ${job.id} to farm ${job.units} land for ${job.payment} cash; trusting ${owner.name} ${percent}% to pay, it expects ${Math.round(expected)}.`,
    };
}

export function proposeBestJob(
    agent: Agent,
    world: WorldState,
    reason: string,
): ActionProposal | null {
    const option = bestJobFor(agent, world);
    return option ? proposeTakingJob(agent, option, reason) : null;
}

export function proposeWorkOrWait(agent: Agent, world: WorldState, reason: string): ActionProposal {
    return (
        proposeBestJob(agent, world, reason) ??
        proposeWait(agent, `${reason} and finds no job worth taking, so waits.`)
    );
}
