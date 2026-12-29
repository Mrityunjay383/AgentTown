import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../../src/config/initialWorld.js";
import {
    acceptJob,
    cancelJob,
    completeJob,
    openJobs,
    postJob,
} from "../../../src/rules/jobs/jobs.js";
import { FINISHED_JOB_FEEDBACK, UNPAID_WORK_PENALTY } from "../../../src/config/reputation.js";
import type { PaymentDecider } from "../../../src/types/brain.js";
import {
    harvestReadyProductions,
    idleLand,
    isBusy,
    startFarming,
} from "../../../src/rules/farming/farming.js";
import type { Agent, WorldState } from "../../../src/types/world.js";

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
                workerId: null,
                productionId: null,
                outcome: null,
                completedTick: null,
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

    describe("accepting a job", () => {
        function accept(jobId: string, agentId = "agent-mira") {
            return { type: "ACCEPT_JOB" as const, agentId, jobId };
        }

        it("starts production on the owner's land, worked by the worker", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2, 25));
            world.tick = 4;

            const result = acceptJob(world, mira, accept("job-1"));

            expect(result.executed).toBe(true);
            expect(world.productions).toEqual([
                {
                    id: "production-1",
                    ownerId: "agent-cora",
                    workerId: "agent-mira",
                    units: 2,
                    cost: 20,
                    foodYield: 40,
                    startTick: 4,
                    readyTick: 14,
                    status: "GROWING",
                    jobId: "job-1",
                },
            ]);
            expect(world.jobs[0]).toMatchObject({
                status: "TAKEN",
                workerId: "agent-mira",
                productionId: "production-1",
            });
        });

        it("charges the farming cost to the owner, not the worker, and moves no pay yet", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2, 25));

            acceptJob(world, mira, accept("job-1"));

            expect(cora.cash).toBe(380);
            expect(world.system.cash).toBe(10_020);
            expect(mira.cash).toBe(400);
        });

        it("makes the worker busy but not the owner, and the land is no longer idle", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2));

            acceptJob(world, mira, accept("job-1"));

            expect(isBusy(world, "agent-mira")).toBe(true);
            expect(isBusy(world, "agent-cora")).toBe(false);
            expect(idleLand(world, cora)).toBe(3);
        });

        it("gives the harvest to the owner, not the worker", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2));
            acceptJob(world, mira, accept("job-1"));

            world.tick = 10;
            harvestReadyProductions(world);

            expect(cora.inventory.food).toBe(50);
            expect(mira.inventory.food).toBe(10);
            expect(isBusy(world, "agent-mira")).toBe(false);
        });

        it("refuses when the owner cannot pay the farming cost, changing nothing", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2));
            cora.cash = 15;

            const result = acceptJob(world, mira, accept("job-1"));

            expect(result.executed).toBe(false);
            expect(result.message).toContain("cannot pay the 20 farming cost");
            expect(world.jobs[0].status).toBe("OPEN");
            expect(world.productions).toHaveLength(0);
            expect(cora.cash).toBe(15);
        });

        it("refuses the owner's own job, a taken job, and a missing job", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2));

            expect(acceptJob(world, cora, accept("job-1", "agent-cora")).message).toContain(
                "own job",
            );

            acceptJob(world, mira, accept("job-1"));
            const bram = world.agents.find((agent) => agent.id === "agent-bram") as Agent;

            expect(acceptJob(world, bram, accept("job-1", "agent-bram")).message).toContain(
                "no longer open",
            );
            expect(acceptJob(world, bram, accept("job-9", "agent-bram")).message).toContain(
                "does not exist",
            );
        });

        it("a taken job can no longer be cancelled", () => {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2));
            acceptJob(world, mira, accept("job-1"));

            expect(cancelJob(world, cora, cancel("job-1")).executed).toBe(false);
        });
    });

    describe("finishing a job", () => {
        const alwaysPay: PaymentDecider = () => ({ pay: true, rationale: "pays" });
        const neverPay: PaymentDecider = () => ({ pay: false, rationale: "keeps it" });

        function takenJob(payment = 25) {
            const { world, cora, mira } = setup(5);
            postJob(world, cora, post(2, payment));
            acceptJob(world, mira, { type: "ACCEPT_JOB", agentId: "agent-mira", jobId: "job-1" });
            world.tick = 10;
            return { world, cora, mira, job: world.jobs[0] };
        }

        it("pays the worker when the owner chooses to pay", () => {
            const { world, cora, mira, job } = takenJob(25);
            const coraCash = cora.cash;

            const completion = completeJob(world, job, alwaysPay);

            expect(completion?.outcome).toBe("PAID");
            expect(cora.cash).toBe(coraCash - 25);
            expect(mira.cash).toBe(400 + 25);
            expect(cora.reputation).toBe(50);
            expect(mira.reputation).toBe(50 + FINISHED_JOB_FEEDBACK);
            expect(job).toMatchObject({ status: "COMPLETED", outcome: "PAID", completedTick: 10 });
        });

        it("costs the owner reputation when they refuse, and the worker gets no cash", () => {
            const { world, cora, mira, job } = takenJob(25);
            const coraCash = cora.cash;

            const completion = completeJob(world, job, neverPay);

            expect(completion?.outcome).toBe("REFUSED");
            expect(completion?.rationale).toBe("keeps it");
            expect(cora.cash).toBe(coraCash);
            expect(mira.cash).toBe(400);
            expect(cora.reputation).toBe(50 - UNPAID_WORK_PENALTY);
            expect(mira.reputation).toBe(50 + FINISHED_JOB_FEEDBACK);
            expect(job.outcome).toBe("REFUSED");
        });

        it("treats an owner who cannot pay as not paying, without asking their brain", () => {
            const { world, cora, mira, job } = takenJob(25);
            cora.cash = 10;
            let asked = false;
            const spy: PaymentDecider = () => {
                asked = true;
                return { pay: true, rationale: "pays" };
            };

            const completion = completeJob(world, job, spy);

            expect(asked).toBe(false);
            expect(completion?.outcome).toBe("UNAFFORDABLE");
            expect(cora.cash).toBe(10);
            expect(mira.cash).toBe(400);
            expect(cora.reputation).toBe(50 - UNPAID_WORK_PENALTY);
        });

        it("never drops reputation below 0", () => {
            const { world, cora, job } = takenJob(25);
            cora.reputation = 4;

            completeJob(world, job, neverPay);

            expect(cora.reputation).toBe(0);
        });

        it("only finishes a job that is TAKEN", () => {
            const { world, cora } = setup(5);
            postJob(world, cora, post(2));

            expect(completeJob(world, world.jobs[0], alwaysPay)).toBeNull();
            expect(world.jobs[0].status).toBe("OPEN");
        });

        it("hands the brain copies, so it cannot change the world", () => {
            const { world, cora, job } = takenJob(25);
            const sneaky: PaymentDecider = (owner) => {
                owner.cash = 0;
                return { pay: true, rationale: "pays" };
            };

            completeJob(world, job, sneaky);

            expect(cora.cash).toBeGreaterThan(0);
        });
    });
});
