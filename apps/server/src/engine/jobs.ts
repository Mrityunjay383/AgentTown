import type { Agent, Job, WorldState } from "../types/world.js";
import type { CancelJobAction, PostJobAction } from "../types/action.js";
import { idleLand } from "./farming.js";
import { PERSONAL_WORK_CAPACITY } from "./farmingConfig.js";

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
