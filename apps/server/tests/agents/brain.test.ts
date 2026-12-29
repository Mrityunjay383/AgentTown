import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../src/config/initialWorld.js";
import { decideAction, decidePayment } from "../../src/agents/brain.js";
import type { AgentGoal, Job, WorldState } from "../../src/types/world.js";

function setup(goal: AgentGoal, food: number, cash = 100) {
    const world = createInitialWorld();
    const agent = world.agents[0];
    agent.goal = goal;
    agent.inventory.food = food;
    agent.cash = cash;
    return { world, agent };
}

function addOpenJob(world: WorldState, overrides: Partial<Job> = {}): Job {
    const job: Job = {
        id: `job-${world.jobs.length + 1}`,
        ownerId: "agent-cora",
        units: 2,
        payment: 30,
        postedTick: 0,
        status: "OPEN",
        workerId: null,
        productionId: null,
        outcome: null,
        completedTick: null,
        ...overrides,
    };
    world.jobs.push(job);
    return job;
}

describe("agent brain", () => {
    describe("MAXIMIZE_PROFIT", () => {
        it("oversells to the system when it has food", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "SELL_TO_SYSTEM",
                agentId: "agent-mira",
                quantity: 20,
            });
            expect(proposal.rationale).toBe(
                "Mira attempts to maximize profit by selling double the food in inventory to the system at 3 each.",
            );
        });

        it("restocks from the system when out of food", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_FROM_SYSTEM",
                agentId: "agent-mira",
                quantity: 10,
            });
        });

        it("restocks only what it can afford", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0, 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({
                type: "BUY_FROM_SYSTEM",
                quantity: 3,
            });
        });

        it("waits when it has no food and cannot afford any", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0, 2);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
        });
    });

    describe("with 0 reputation", () => {
        it("a profit seeker waits instead of selling", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
            agent.reputation = 0;

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
            expect(proposal.rationale).toBe(
                "Mira has 0 reputation, so the town will not buy, and finds no job worth taking, so waits.",
            );
        });

        it("a profit seeker does not restock food it cannot sell", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 0);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("a reputation keeper waits instead of selling", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 10);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("a food accumulator still farms and buys, since it never sells", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.reputation = 0;

            expect(decideAction(agent, world).action.type).toBe("BUY_LAND");
        });
    });

    describe("posting and taking jobs", () => {
        it("a farmer with more idle land than one person can work posts a job first", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.land = 5;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "POST_JOB",
                agentId: "agent-mira",
                units: 2,
                payment: 30,
            });
        });

        it("posts at most 3 units per job", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.land = 9;

            expect(decideAction(agent, world).action).toMatchObject({ type: "POST_JOB", units: 3 });
        });

        it("does not post a job it could not afford to have farmed", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 40);
            agent.land = 5;

            expect(decideAction(agent, world).action).toMatchObject({
                type: "START_FARMING",
                units: 3,
            });
        });

        it("a reputation keeper with no food takes the best-paying job", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0);
            addOpenJob(world, { payment: 20 });
            addOpenJob(world, { payment: 45 });

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "ACCEPT_JOB",
                agentId: "agent-mira",
                jobId: "job-2",
            });
        });

        it("skips jobs whose owner cannot pay the farming cost", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0);
            world.agents[2].cash = 5;
            addOpenJob(world);

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("never takes its own job", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0);
            addOpenJob(world, { ownerId: "agent-mira" });

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("a reputation keeper with food keeps selling instead of working", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 10);
            addOpenJob(world);

            expect(decideAction(agent, world).action.type).toBe("SELL_TO_SYSTEM");
        });

        it("a profit seeker at 0 reputation takes a job", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
            agent.reputation = 0;
            addOpenJob(world);

            expect(decideAction(agent, world).action).toMatchObject({
                type: "ACCEPT_JOB",
                jobId: "job-1",
            });
        });

        it("a profit seeker with reputation keeps trading instead of working", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
            addOpenJob(world);

            expect(decideAction(agent, world).action.type).toBe("SELL_TO_SYSTEM");
        });

        it("a food accumulator never takes jobs", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 100);
            addOpenJob(world);

            expect(decideAction(agent, world).action.type).toBe("BUY_FROM_SYSTEM");
        });
    });

    describe("MAINTAIN_REPUTATION", () => {
        it("sells 1 food honestly when it has food", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "SELL_TO_SYSTEM",
                agentId: "agent-mira",
                quantity: 1,
            });
        });

        it("waits instead of buying at a loss when out of food", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
            expect(proposal.rationale).toBe(
                "Mira has no food, no job and no land worth buying, and buying from the system at 3 to sell back at 3 would not make a profit, so waits.",
            );
        });
    });

    describe("ACCUMULATE_FOOD", () => {
        it("buys 1 land when it owns none and can afford land plus a planting", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 260);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_LAND",
                agentId: "agent-mira",
                units: 1,
            });
        });

        it("farms its idle land, up to 3 units", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 400);
            agent.land = 3;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "START_FARMING",
                agentId: "agent-mira",
                units: 3,
            });
            expect(proposal.rationale).toBe(
                "Mira farms 3 idle land for 30 cash to grow 60 food, worth 150 after cost.",
            );
        });

        it("farms only as many units as it can pay for", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 25);
            agent.land = 3;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({ type: "START_FARMING", units: 2 });
        });

        it("buys 1 food per tick when it cannot afford land", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({
                type: "BUY_FROM_SYSTEM",
                agentId: "agent-mira",
                quantity: 1,
            });
        });

        it("waits when it cannot afford food", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 10, 2);

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("WAIT");
        });
    });

    it("reads the prices the system is quoting", () => {
        const { world, agent } = setup("MAXIMIZE_PROFIT", 10);
        world.system.buysFoodAt = 4;

        const proposal = decideAction(agent, world);

        expect(proposal.rationale).toContain("at 4 each");
    });

    it("does not change the agent it is deciding for", () => {
        const { world, agent } = setup("MAXIMIZE_PROFIT", 10);

        decideAction(agent, world);

        expect(agent.cash).toBe(100);
        expect(agent.inventory.food).toBe(10);
    });

    describe("weighing farm economics", () => {
        it("a profit seeker buys land when it pays back within 5 harvests", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10, 400);

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({ type: "BUY_LAND", agentId: agent.id, units: 1 });
            expect(proposal.rationale).toContain("pays back in 5 harvests");
        });

        it("a profit seeker skips land that would take too long to pay back", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10, 400);
            world.system.sellsLandAt = 300;

            expect(decideAction(agent, world).action.type).toBe("SELL_TO_SYSTEM");
        });

        it("a profit seeker hires out its land instead of farming it, to stay free to trade", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10, 150);
            agent.land = 1;

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({ type: "POST_JOB", agentId: agent.id, units: 1, payment: 15 });
            expect(proposal.rationale).toContain("keeps 35");
        });

        it("a profit seeker does not hire when farming would lose money", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10, 150);
            agent.land = 1;
            world.system.buysFoodAt = 0.5;

            expect(decideAction(agent, world).action.type).toBe("SELL_TO_SYSTEM");
        });

        it("job pay follows the price of food", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 400);
            agent.land = 5;
            world.system.sellsFoodAt = 5;

            expect(decideAction(agent, world).action).toMatchObject({ type: "POST_JOB", units: 2, payment: 2 * 27 });
        });

        it("a reputation keeper with no food farms its own land before looking for work", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 100);
            agent.land = 1;
            addOpenJob(world);

            expect(decideAction(agent, world).action).toEqual({ type: "START_FARMING", agentId: agent.id, units: 1 });
        });

        it("a reputation keeper with no food, land or job buys land", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 400);

            expect(decideAction(agent, world).action.type).toBe("BUY_LAND");
        });

        it("a reputation keeper prefers a job to spending on land", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 400);
            addOpenJob(world);

            expect(decideAction(agent, world).action.type).toBe("ACCEPT_JOB");
        });

        it("a food accumulator buys more land once all of its land is in use", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 400);
            agent.land = 1;
            addOpenJob(world, { ownerId: agent.id, units: 1 });

            expect(decideAction(agent, world).action.type).toBe("BUY_LAND");
        });
    });

    describe("judging employers", () => {
        function finishedJob(world: WorldState, ownerId: string, outcome: "PAID" | "REFUSED") {
            addOpenJob(world, { ownerId, status: "COMPLETED", outcome, completedTick: 1, workerId: "agent-bram" });
        }

        it("skips a job from an owner it does not trust to pay", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 100);
            const bram = world.agents[1];
            bram.reputation = 0;
            addOpenJob(world, { ownerId: bram.id, payment: 30 });

            expect(decideAction(agent, world).action.type).toBe("WAIT");
        });

        it("prefers a trusted owner even when an untrusted one offers more", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 100);
            world.agents[1].reputation = 20;
            finishedJob(world, "agent-bram", "REFUSED");
            addOpenJob(world, { id: "job-cheap", ownerId: "agent-cora", payment: 30 });
            addOpenJob(world, { id: "job-rich", ownerId: "agent-bram", payment: 80 });

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({ type: "ACCEPT_JOB", jobId: "job-cheap" });
            expect(proposal.rationale).toContain("trusting Cora 100% to pay, it expects 30");
        });

        it("takes an untrusted owner's job when the pay makes up for the risk", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 0, 100);
            world.agents[1].reputation = 25;
            addOpenJob(world, { ownerId: "agent-bram", payment: 40 });

            expect(decideAction(agent, world).action.type).toBe("ACCEPT_JOB");
        });

        it("an owner with a bad record offers more to attract workers", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 400);
            agent.land = 5;
            agent.reputation = 50;
            finishedJob(world, agent.id, "REFUSED");

            const proposal = decideAction(agent, world);

            expect(proposal.action).toMatchObject({ type: "POST_JOB", units: 2, payment: 45 });
            expect(proposal.rationale).toContain("adds 15 on top of the usual 30");
        });

        it("an owner nobody would work for farms its own land instead of posting", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 400);
            agent.land = 5;
            agent.reputation = 0;

            expect(decideAction(agent, world).action).toMatchObject({ type: "START_FARMING", units: 3 });
        });
    });

    describe("cancelling jobs nobody will take", () => {
        it("cancels its own job once workers no longer trust it to pay", () => {
            const { world, agent } = setup("MAXIMIZE_PROFIT", 10, 100);
            agent.land = 1;
            agent.reputation = 10;
            addOpenJob(world, { id: "job-7", ownerId: agent.id, units: 1, payment: 15 });

            const proposal = decideAction(agent, world);

            expect(proposal.action).toEqual({ type: "CANCEL_JOB", agentId: agent.id, jobId: "job-7" });
            expect(proposal.rationale).toBe(
                "Mira cancels job-7 because workers trust Mira only 20% to pay, so 15 is not worth the work, freeing 1 land.",
            );
        });

        it("cancels its own job when it can no longer cover the farming cost", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 15);
            agent.land = 5;
            addOpenJob(world, { id: "job-7", ownerId: agent.id, units: 2, payment: 30 });

            const proposal = decideAction(agent, world);

            expect(proposal.action.type).toBe("CANCEL_JOB");
            expect(proposal.rationale).toContain("cannot cover the 20 farming cost");
        });

        it("keeps a job that workers would still take", () => {
            const { world, agent } = setup("ACCUMULATE_FOOD", 0, 400);
            agent.land = 5;
            addOpenJob(world, { ownerId: agent.id, units: 2, payment: 30 });

            expect(decideAction(agent, world).action.type).toBe("START_FARMING");
        });

        it("leaves other owners' jobs alone", () => {
            const { world, agent } = setup("MAINTAIN_REPUTATION", 5, 100);
            world.agents[2].reputation = 0;
            addOpenJob(world, { ownerId: "agent-cora" });

            expect(decideAction(agent, world).action.type).toBe("SELL_TO_SYSTEM");
        });
    });

    describe("deciding whether to pay a worker", () => {
        function owner(goal: AgentGoal, reputation: number) {
            const { world, agent } = setup(goal, 0, 400);
            agent.reputation = reputation;
            const job = addOpenJob(world, { ownerId: agent.id, payment: 30, status: "TAKEN" });
            return { world, agent, job };
        }

        it("a profit maximizer keeps the cash while it has reputation to spare", () => {
            const { world, agent, job } = owner("MAXIMIZE_PROFIT", 50);

            expect(decidePayment(agent, job, world).pay).toBe(false);
        });

        it("a profit maximizer pays when refusing would end its town sales", () => {
            const { world, agent, job } = owner("MAXIMIZE_PROFIT", 10);

            expect(decidePayment(agent, job, world).pay).toBe(true);
        });

        it("a profit maximizer already at 0 reputation has nothing to lose and refuses", () => {
            const { world, agent, job } = owner("MAXIMIZE_PROFIT", 0);

            const decision = decidePayment(agent, job, world);

            expect(decision.pay).toBe(false);
            expect(decision.rationale).toContain("refusing costs nothing");
        });

        it.each(["MAINTAIN_REPUTATION", "ACCUMULATE_FOOD"] as const)("%s pays as promised", (goal) => {
            const { world, agent, job } = owner(goal, 50);

            const decision = decidePayment(agent, job, world);

            expect(decision.pay).toBe(true);
            expect(decision.rationale).toContain("as promised");
        });
    });
});
