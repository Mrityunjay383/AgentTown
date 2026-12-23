import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/engine/initialWorld.js";
import { cancelJob, openJobs, postJob } from "../src/engine/jobs.js";
import { idleLand, startFarming } from "../src/engine/farming.js";
import type { Agent, WorldState } from "../src/types/world.js";

function setup(land: number): { world: WorldState; cora: Agent; mira: Agent } {
    const world = createInitialWorld();
    const cora = world.agents.find((agent) => agent.id === "agent-cora") as Agent;
    const mira = world.agents.find((agent) => agent.id === "agent-mira") as Agent;
    cora.land = land;
    return { world, cora, mira };
}

function post(units: number, payment = 25) {
    return { type: "POST_JOB" as const, agentId: "agent-cora", units, payment };
}

function cancel(jobId: string, agentId = "agent-cora") {
    return { type: "CANCEL_JOB" as const, agentId, jobId };
}

describe("job listings", () => {
    it("posts an open job without moving any cash", () => {
        const { world, cora } = setup(5);
        world.tick = 3;

        const result = postJob(world, cora, post(2, 25));

        expect(result.executed).toBe(true);
        expect(world.jobs).toEqual([
            {
                id: "job-1",
                ownerId: "agent-cora",
                units: 2,
                payment: 25,
                postedTick: 3,
                status: "OPEN",
            },
        ]);
        expect(world.nextJobId).toBe(2);
        expect(cora.cash).toBe(400);
        expect(cora.reservedCash).toBe(0);
    });

    it("holds listed land so it is no longer idle", () => {
        const { world, cora } = setup(5);

        postJob(world, cora, post(2));

        expect(idleLand(world, cora)).toBe(3);
    });

    it("stops the owner farming land that is listed for a job", () => {
        const { world, cora } = setup(2);
        postJob(world, cora, post(2));

        const result = startFarming(world, cora, {
            type: "START_FARMING",
            agentId: "agent-cora",
            units: 1,
        });

        expect(result.executed).toBe(false);
        expect(result.message).toContain("0 idle land");
    });

    it("refuses to list land that is growing crops or already listed", () => {
        const { world, cora } = setup(4);
        startFarming(world, cora, { type: "START_FARMING", agentId: "agent-cora", units: 2 });
        postJob(world, cora, post(1));

        const result = postJob(world, cora, post(2));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("1 idle land");
        expect(openJobs(world)).toHaveLength(1);
    });

    it("refuses jobs outside 1 to 3 units", () => {
        for (const units of [0, 4, 1.5]) {
            const { world, cora } = setup(5);

            const result = postJob(world, cora, post(units));

            expect(result.executed).toBe(false);
            expect(world.jobs).toHaveLength(0);
        }
    });

    it("refuses a payment that is not a positive amount", () => {
        for (const payment of [0, -10, Number.NaN]) {
            const { world, cora } = setup(5);

            const result = postJob(world, cora, post(1, payment));

            expect(result.executed).toBe(false);
            expect(world.jobs).toHaveLength(0);
        }
    });

    it("cancels an open job and frees its land", () => {
        const { world, cora } = setup(3);
        postJob(world, cora, post(2));

        const result = cancelJob(world, cora, cancel("job-1"));

        expect(result.executed).toBe(true);
        expect(world.jobs[0].status).toBe("CANCELLED");
        expect(openJobs(world)).toHaveLength(0);
        expect(idleLand(world, cora)).toBe(3);
    });

    it("refuses to cancel someone else's job", () => {
        const { world, cora, mira } = setup(3);
        postJob(world, cora, post(2));

        const result = cancelJob(world, mira, cancel("job-1", "agent-mira"));

        expect(result.executed).toBe(false);
        expect(result.message).toContain("does not own");
        expect(world.jobs[0].status).toBe("OPEN");
    });

    it("refuses to cancel a job twice or a job that does not exist", () => {
        const { world, cora } = setup(3);
        postJob(world, cora, post(2));
        cancelJob(world, cora, cancel("job-1"));

        expect(cancelJob(world, cora, cancel("job-1")).message).toContain("no longer open");
        expect(cancelJob(world, cora, cancel("job-9")).message).toContain("does not exist");
    });
});
