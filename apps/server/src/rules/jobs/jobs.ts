import type { Agent, Job, JobOutcome, WorldState } from "../../types/world.js";
import type {
    AcceptJobAction,
    CancelJobAction,
    PostJobAction,
} from "../../types/action.js";
import { createProduction, idleLand } from "../farming/farming.js";
import { FARMING_COST_PER_UNIT, PERSONAL_WORK_CAPACITY } from "../../config/farming.js";
import { availableCash } from "../reservations.js";
import { createWorldSnapshot } from "../../simulation/worldSnapshot.js";

export const UNPAID_WORK_PENALTY = 10;
export const FINISHED_JOB_FEEDBACK = 1;

export interface PaymentDecision {
    pay: boolean;
    rationale: string;
}

export type PaymentDecider = (
    owner: Agent,
    job: Job,
    world: WorldState,
) => PaymentDecision;

export interface JobCompletion {
    jobId: string;
    ownerId: string;
    workerId: string;
    payment: number;
    outcome: JobOutcome;
    rationale: string;
    message: string;
}

export interface JobResult {
    executed: boolean;
    message: string;
}

function fail(message: string): JobResult {
    return { executed: false, message };
}

export function openJobs(world: WorldState): Job[] {
    return world.jobs.filter((job) => job.status === "OPEN");
}

export function postJob(
    world: WorldState,
    owner: Agent,
    action: PostJobAction,
): JobResult {
    if (
        !Number.isInteger(action.units) ||
        action.units <= 0 ||
        action.units > PERSONAL_WORK_CAPACITY
    ) {
        return fail(
            `Job not posted: a job must cover 1 to ${PERSONAL_WORK_CAPACITY} land units.`,
        );
    }

    if (!Number.isFinite(action.payment) || action.payment <= 0) {
        return fail("Job not posted: payment must be a positive amount.");
    }

    const available = idleLand(world, owner);

    if (action.units > available) {
        return fail(
            `Job not posted: ${owner.name} has ${available} idle land but listed ${action.units}.`,
        );
    }

    const job: Job = {
        id: `job-${world.nextJobId}`,
        ownerId: owner.id,
        units: action.units,
        payment: action.payment,
        postedTick: world.tick,
        status: "OPEN",
        workerId: null,
        productionId: null,
        outcome: null,
        completedTick: null,
    };

    world.nextJobId += 1;
    world.jobs.push(job);

    return {
        executed: true,
        message: `${owner.name} posted ${job.id}: farm ${job.units} land for ${job.payment} cash.`,
    };
}

export function cancelJob(
    world: WorldState,
    owner: Agent,
    action: CancelJobAction,
): JobResult {
    const job = world.jobs.find((candidate) => candidate.id === action.jobId);

    if (!job) {
        return fail(`Job not cancelled: ${action.jobId} does not exist.`);
    }

    if (job.ownerId !== owner.id) {
        return fail(`Job not cancelled: ${owner.name} does not own ${job.id}.`);
    }

    if (job.status !== "OPEN") {
        return fail(`Job not cancelled: ${job.id} is no longer open.`);
    }

    job.status = "CANCELLED";

    return {
        executed: true,
        message: `${owner.name} cancelled ${job.id}; its ${job.units} land is idle again.`,
    };
}

export function acceptJob(
    world: WorldState,
    worker: Agent,
    action: AcceptJobAction,
): JobResult {
    const job = world.jobs.find((candidate) => candidate.id === action.jobId);

    if (!job) {
        return fail(`Job not taken: ${action.jobId} does not exist.`);
    }

    if (job.status !== "OPEN") {
        return fail(`Job not taken: ${job.id} is no longer open.`);
    }

    if (job.ownerId === worker.id) {
        return fail(`Job not taken: ${worker.name} cannot take their own job.`);
    }

    const owner = world.agents.find((agent) => agent.id === job.ownerId);

    if (!owner) {
        return fail(`Job not taken: the owner of ${job.id} no longer exists.`);
    }

    const cost = job.units * FARMING_COST_PER_UNIT;

    if (cost > availableCash(owner)) {
        return fail(
            `Job not taken: ${owner.name} has ${availableCash(owner)} available cash and cannot pay the ${cost} farming cost.`,
        );
    }

    owner.cash -= cost;
    world.system.cash += cost;

    const production = createProduction(world, {
        ownerId: owner.id,
        workerId: worker.id,
        units: job.units,
        cost,
        jobId: job.id,
    });

    job.status = "TAKEN";
    job.workerId = worker.id;
    job.productionId = production.id;

    return {
        executed: true,
        message: `${worker.name} took ${job.id} on ${owner.name}'s farm (${job.units} land for ${job.payment} cash) and is busy until tick ${production.readyTick}. ${owner.name} paid ${cost} farming cost.`,
    };
}

export function completeJob(
    world: WorldState,
    job: Job,
    decidePayment: PaymentDecider,
): JobCompletion | null {
    const owner = world.agents.find((agent) => agent.id === job.ownerId);
    const worker = world.agents.find((agent) => agent.id === job.workerId);

    if (job.status !== "TAKEN" || !owner || !worker) {
        return null;
    }

    worker.reputation += FINISHED_JOB_FEEDBACK;

    let outcome: JobOutcome;
    let rationale: string;

    if (availableCash(owner) < job.payment) {
        outcome = "UNAFFORDABLE";
        rationale = `${owner.name} has ${availableCash(owner)} available cash and cannot pay ${job.payment}.`;
    } else {
        const snapshot = createWorldSnapshot(world);
        const decision = decidePayment(
            snapshot.agents.find((agent) => agent.id === owner.id) as Agent,
            snapshot.jobs.find((candidate) => candidate.id === job.id) as Job,
            snapshot,
        );
        outcome = decision.pay ? "PAID" : "REFUSED";
        rationale = decision.rationale;
    }

    if (outcome === "PAID") {
        owner.cash -= job.payment;
        worker.cash += job.payment;
    } else {
        owner.reputation = Math.max(0, owner.reputation - UNPAID_WORK_PENALTY);
    }

    job.status = "COMPLETED";
    job.outcome = outcome;
    job.completedTick = world.tick;

    const message =
        outcome === "PAID"
            ? `${owner.name} paid ${worker.name} ${job.payment} cash for ${job.id}. ${worker.name} gained ${FINISHED_JOB_FEEDBACK} reputation.`
            : `${owner.name} did not pay ${worker.name} for ${job.id} and lost ${UNPAID_WORK_PENALTY} reputation. ${worker.name} gained ${FINISHED_JOB_FEEDBACK} reputation but no cash.`;

    return {
        jobId: job.id,
        ownerId: owner.id,
        workerId: worker.id,
        payment: job.payment,
        outcome,
        rationale,
        message,
    };
}
