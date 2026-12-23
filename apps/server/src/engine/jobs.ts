import type { Agent, Job, WorldState } from "../types/world.js";
import type {
    AcceptJobAction,
    CancelJobAction,
    PostJobAction,
} from "../types/action.js";
import { createProduction, idleLand } from "./farming.js";
import { FARMING_COST_PER_UNIT, PERSONAL_WORK_CAPACITY } from "./farmingConfig.js";
import { availableCash } from "./reservations.js";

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
