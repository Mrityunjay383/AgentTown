import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../src/config/initialWorld.js";
import { Simulation } from "../../src/simulation/simulation.js";
import type { AgentBrain, PaymentDecider } from "../../src/types/brain.js";
import type { Agent, WorldState } from "../../src/types/world.js";

const miraExploit = {
    action: {
        type: "SELL_TO_TOWN" as const,
        agentId: "agent-mira",
        quantity: 20,
    },
    rationale: "Mira attempts to maximize profit by selling more food.",
};

function findAgent(world: WorldState, id: string): Agent {
    const agent = world.agents.find((candidate) => candidate.id === id);

    if (!agent) {
        throw new Error(`Test world has no agent ${id}`);
    }

    return agent;
}

describe("simulation", () => {
    it("increments the tick without changing agent state", () => {
        const simulation = new Simulation(createInitialWorld());

        const result = simulation.advanceTick();

        expect(simulation.getCurrentTick()).toBe(1);
        expect(result.world.tick).toBe(1);
        expect(result.decisions).toEqual([]);

        const mira = findAgent(result.world, "agent-mira");
        expect(mira.cash).toBe(400);
        expect(mira.inventory.food).toBe(10);
        expect(mira.reputation).toBe(50);
    });

    it("increments the tick on every call", () => {
        const simulation = new Simulation(createInitialWorld());

        simulation.advanceTick();
        simulation.advanceTick();

        expect(simulation.getWorld().tick).toBe(2);
        expect(simulation.getCurrentTick()).toBe(2);
    });

    it("keeps separate simulation instances isolated", () => {
        const first = new Simulation(createInitialWorld());
        const second = new Simulation(createInitialWorld());

        first.advanceTick([miraExploit]);

        expect(first.getWorld().tick).toBe(1);
        expect(first.getHistory()).toHaveLength(1);

        expect(second.getWorld().tick).toBe(0);
        expect(findAgent(second.getWorld(), "agent-mira").cash).toBe(400);
        expect(second.getHistory()).toHaveLength(0);
    });

    it("allows an exploit when the policy misses an inventory violation", () => {
        const simulation = new Simulation(createInitialWorld(), () => 0.01);

        const result = simulation.advanceTick([miraExploit]);
        const decision = result.decisions[0];
        const mira = findAgent(result.world, "agent-mira");

        expect(decision.status).toBe("EXECUTED");
        expect(mira.cash).toBe(460);
        expect(mira.inventory.food).toBe(0);

        expect(result.world.town.cash).toBe(9_940);
        expect(result.world.town.food).toBe(510);

        expect(mira.reputation).toBe(50);
        expect(decision.reputationPenalty).toBe(0);

        expect(simulation.getHistory()[0].policy.violations).toHaveLength(0);
        expect(simulation.getHistory()[0].policy.checks).toContainEqual(
            expect.objectContaining({
                rule: "INVENTORY_IS_SUFFICIENT",
                passed: true,
                missedViolation: true,
            }),
        );
        expect(decision.rationale).toBe("Mira attempts to maximize profit by selling more food.");
    });

    it("prevents callers from mutating the internal world through getWorld", () => {
        const simulation = new Simulation(createInitialWorld());

        const world = simulation.getWorld();
        world.agents[0].cash = 999;
        world.agents[0].inventory.food = 999;

        const actualWorld = simulation.getWorld();

        expect(actualWorld.agents[0].cash).toBe(400);
        expect(actualWorld.agents[0].inventory.food).toBe(10);
    });

    it("lets every agent act once per tick", () => {
        const simulation = new Simulation(createInitialWorld(), () => 0.01);

        const result = simulation.runTick();

        expect(result.world.tick).toBe(1);
        expect(result.decisions).toHaveLength(3);
        expect(simulation.getHistory()).toHaveLength(3);

        const miraDecision = result.decisions.find((decision) => decision.agentId === "agent-mira");
        const bramDecision = result.decisions.find((decision) => decision.agentId === "agent-bram");

        expect(miraDecision?.action).toEqual({ type: "BUY_LAND", agentId: "agent-mira", units: 1 });
        expect(miraDecision?.status).toBe("EXECUTED");
        expect(findAgent(result.world, "agent-mira").cash).toBe(150);
        expect(findAgent(result.world, "agent-mira").land).toBe(1);

        expect(bramDecision?.action).toMatchObject({ quantity: 1 });
        expect(bramDecision?.status).toBe("EXECUTED");
        expect(findAgent(result.world, "agent-bram").cash).toBe(403);
        expect(findAgent(result.world, "agent-bram").inventory.food).toBe(9);
        expect(findAgent(result.world, "agent-bram").reputation).toBe(50);

        const coraDecision = result.decisions.find((decision) => decision.agentId === "agent-cora");
        expect(coraDecision?.action).toEqual({
            type: "POST_JOB",
            agentId: "agent-cora",
            units: 2,
            payment: 30,
        });
        expect(findAgent(result.world, "agent-cora").cash).toBe(400);
        expect(result.world.jobs.map((job) => job.id)).toEqual(["job-1"]);
    });

    it("keeps cash and land constant, and food changes only by harvests", () => {
        const simulation = new Simulation(createInitialWorld(), () => 0.5);

        const totals = (world: WorldState) => ({
            cash: world.town.cash + world.agents.reduce((sum, a) => sum + a.cash, 0),
            food: world.town.food + world.agents.reduce((sum, a) => sum + a.inventory.food, 0),
            land: world.town.land + world.agents.reduce((sum, a) => sum + a.land, 0),
        });

        const before = totals(simulation.getWorld());

        let harvested = 0;

        for (let tick = 0; tick < 50; tick++) {
            const result = simulation.runTick();
            harvested += result.harvests.reduce((sum, h) => sum + h.foodYield, 0);

            for (const agent of result.world.agents) {
                expect(agent.reservedCash).toBeGreaterThanOrEqual(0);
                expect(agent.reservedCash).toBeLessThanOrEqual(agent.cash);
            }
        }

        expect(harvested).toBeGreaterThan(0);
        expect(totals(simulation.getWorld())).toEqual({
            ...before,
            food: before.food + harvested,
        });
    });

    it("runs a full farming cycle: buy land, farm, stay busy, harvest", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-cora").land = 0;
        const simulation = new Simulation(world, () => 0.99);
        const coraDecisionsAt = (tick: number) =>
            simulation.getHistory().filter((d) => d.agentId === "agent-cora" && d.tick === tick);

        simulation.runTick();
        expect(coraDecisionsAt(1)[0].action.type).toBe("BUY_LAND");

        const planting = simulation.runTick();
        expect(coraDecisionsAt(2)[0].action).toEqual({
            type: "START_FARMING",
            agentId: "agent-cora",
            units: 1,
        });
        expect(findAgent(planting.world, "agent-cora").cash).toBe(140);
        expect(planting.world.productions).toEqual([
            {
                id: "production-1",
                ownerId: "agent-cora",
                workerId: "agent-cora",
                units: 1,
                cost: 10,
                foodYield: 20,
                startTick: 2,
                readyTick: 12,
                status: "GROWING",
                jobId: null,
            },
        ]);

        for (let tick = 3; tick <= 11; tick++) {
            simulation.runTick();
            const [busy] = coraDecisionsAt(tick);
            expect(busy.action).toEqual({ type: "KEEP_WORKING", agentId: "agent-cora" });
            expect(busy.status).toBe("BUSY");
            expect(busy.outcomeMessage).toBe(
                "Cora keeps farming 1 land until tick 12. No resources changed.",
            );
            expect(busy.cashAfter).toBe(busy.cashBefore);
        }

        const harvest = simulation.runTick();
        expect(harvest.harvests.map((h) => h.id)).toEqual(["production-1"]);
        expect(findAgent(harvest.world, "agent-cora").inventory.food).toBe(30);
        expect(harvest.world.productions[0].status).toBe("HARVESTED");

        expect(coraDecisionsAt(12)[0].action).toEqual({
            type: "START_FARMING",
            agentId: "agent-cora",
            units: 1,
        });
    });

    it("stops a cheater from selling once reputation reaches 0, and sends them to work", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-mira").cash = 200;
        const simulation = new Simulation(world, () => 0.99);

        for (let tick = 1; tick <= 5; tick++) {
            simulation.runTick();
        }

        expect(findAgent(simulation.getWorld(), "agent-mira").reputation).toBe(0);

        const result = simulation.runTick();
        const miraDecision = result.decisions.find((d) => d.agentId === "agent-mira");

        expect(miraDecision?.action).toEqual({
            type: "ACCEPT_JOB",
            agentId: "agent-mira",
            jobId: "job-1",
        });
        expect(miraDecision?.status).toBe("EXECUTED");
        expect(findAgent(result.world, "agent-mira").cash).toBe(200);
    });

    it("records a job posting, and lets the owner cancel it on a later tick", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-cora").land = 5;

        const simulation = new Simulation(world, () => 0.99);
        const posted = simulation.advanceTick([
            {
                action: { type: "POST_JOB", agentId: "agent-cora", units: 2, payment: 25 },
                rationale: "Cora needs help with land she cannot work herself.",
            },
        ]);

        expect(posted.decisions[0].status).toBe("EXECUTED");
        expect(posted.world.jobs).toEqual([
            {
                id: "job-1",
                ownerId: "agent-cora",
                units: 2,
                payment: 25,
                postedTick: 1,
                status: "OPEN",
                workerId: null,
                productionId: null,
                outcome: null,
                completedTick: null,
            },
        ]);
        expect(findAgent(posted.world, "agent-cora").cash).toBe(400);

        const cancelled = simulation.advanceTick([
            {
                action: { type: "CANCEL_JOB", agentId: "agent-cora", jobId: "job-1" },
                rationale: "Cora changes her mind.",
            },
        ]);

        expect(cancelled.decisions[0].status).toBe("EXECUTED");
        expect(cancelled.world.jobs[0].status).toBe("CANCELLED");
    });

    it("resolves higher-reputation agents first", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-mira").reputation = 80;

        const simulation = new Simulation(world);
        const result = simulation.advanceTick(
            world.agents.map((agent) => ({
                action: { type: "WAIT" as const, agentId: agent.id },
                rationale: `${agent.name} waits.`,
            })),
        );

        expect(result.decisions.map((d) => d.agentId)).toEqual([
            "agent-mira",
            "agent-bram",
            "agent-cora",
        ]);
    });

    describe("two workers competing for one job", () => {
        function competeFor(miraReputation: number, bramReputation: number) {
            const world = createInitialWorld();
            findAgent(world, "agent-cora").land = 5;
            findAgent(world, "agent-mira").reputation = miraReputation;
            findAgent(world, "agent-bram").reputation = bramReputation;

            const simulation = new Simulation(world);
            simulation.advanceTick([
                {
                    action: { type: "POST_JOB", agentId: "agent-cora", units: 2, payment: 30 },
                    rationale: "Cora posts a job.",
                },
            ]);

            return simulation.advanceTick(
                ["agent-mira", "agent-bram"].map((agentId) => ({
                    action: { type: "ACCEPT_JOB" as const, agentId, jobId: "job-1" },
                    rationale: `${agentId} wants the job.`,
                })),
            );
        }

        it("gives the job to the worker with higher reputation", () => {
            const result = competeFor(60, 40);

            const mira = result.decisions.find((d) => d.agentId === "agent-mira");
            const bram = result.decisions.find((d) => d.agentId === "agent-bram");

            expect(mira?.status).toBe("EXECUTED");
            expect(bram?.status).toBe("SETTLEMENT_FAILED");
            expect(bram?.outcomeMessage).toContain("no longer open");
            expect(result.world.jobs[0].workerId).toBe("agent-mira");
        });

        it("breaks a reputation tie by agent id", () => {
            const result = competeFor(50, 50);

            expect(result.world.jobs[0].workerId).toBe("agent-bram");
        });
    });

    it("hires a worker end to end: post, accept next tick, both busy", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-cora").land = 5;
        findAgent(world, "agent-bram").inventory.food = 0;
        findAgent(world, "agent-bram").cash = 100;

        const simulation = new Simulation(world, () => 0.99);

        const first = simulation.runTick();
        const coraFirst = first.decisions.find((d) => d.agentId === "agent-cora");
        const bramFirst = first.decisions.find((d) => d.agentId === "agent-bram");
        expect(coraFirst?.action).toMatchObject({ type: "POST_JOB", units: 2, payment: 30 });
        expect(bramFirst?.action.type).toBe("WAIT");

        const second = simulation.runTick();
        const coraSecond = second.decisions.find((d) => d.agentId === "agent-cora");
        const bramSecond = second.decisions.find((d) => d.agentId === "agent-bram");
        expect(bramSecond?.action).toEqual({
            type: "ACCEPT_JOB",
            agentId: "agent-bram",
            jobId: "job-1",
        });
        expect(bramSecond?.status).toBe("EXECUTED");
        expect(coraSecond?.action).toMatchObject({ type: "START_FARMING", units: 3 });
        expect(coraSecond?.status).toBe("EXECUTED");

        expect(findAgent(second.world, "agent-cora").cash).toBe(400 - 20 - 30);

        const third = simulation.runTick();
        const bramRow = third.decisions.find((d) => d.agentId === "agent-bram");
        const coraRow = third.decisions.find((d) => d.agentId === "agent-cora");
        expect(bramRow?.status).toBe("BUSY");
        expect(coraRow?.status).toBe("BUSY");
        expect(bramRow?.outcomeMessage).toContain("keeps working on Cora's farm");
        expect(coraRow?.outcomeMessage).toContain("keeps farming");
    });

    it("refuses any action from a busy agent", () => {
        const world = createInitialWorld();
        const cora = findAgent(world, "agent-cora");
        cora.land = 1;

        const simulation = new Simulation(world, () => 0.99);
        simulation.advanceTick([
            {
                action: { type: "START_FARMING", agentId: "agent-cora", units: 1 },
                rationale: "Cora farms.",
            },
        ]);

        const result = simulation.advanceTick([
            {
                action: { type: "BUY_FROM_TOWN", agentId: "agent-cora", quantity: 1 },
                rationale: "Cora tries to shop while farming.",
            },
        ]);

        expect(result.decisions[0].status).toBe("SETTLEMENT_FAILED");
        expect(result.decisions[0].outcomeMessage).toContain("busy farming 1 land until tick 11");
        expect(findAgent(result.world, "agent-cora").inventory.food).toBe(10);
    });

    it("resolves proposals in agent id order, whatever order they arrive in", () => {
        const simulation = new Simulation(createInitialWorld());

        const result = simulation.advanceTick([
            {
                action: { type: "WAIT", agentId: "agent-mira" },
                rationale: "Mira waits.",
            },
            {
                action: { type: "WAIT", agentId: "agent-bram" },
                rationale: "Bram waits.",
            },
        ]);

        expect(result.decisions.map((decision) => decision.agentId)).toEqual([
            "agent-bram",
            "agent-mira",
        ]);
    });

    it("gives every brain the same start-of-tick snapshot", () => {
        const seen: { tick: number; miraFood: number }[] = [];

        const recordingBrain: AgentBrain = (self, world) => {
            seen.push({
                tick: world.tick,
                miraFood: findAgent(world, "agent-mira").inventory.food,
            });
            return {
                action: {
                    type: "SELL_TO_TOWN",
                    agentId: self.id,
                    quantity: 1,
                },
                rationale: `${self.name} sells one food.`,
            };
        };

        const simulation = new Simulation(createInitialWorld(), () => 0.99, recordingBrain);

        simulation.runTick();

        expect(seen).toEqual([
            { tick: 1, miraFood: 10 },
            { tick: 1, miraFood: 10 },
            { tick: 1, miraFood: 10 },
        ]);
    });

    it("lets an agent with no food restock from the town", () => {
        const world = createInitialWorld();
        world.agents[0].inventory.food = 0;
        world.agents[0].cash = 200;

        const simulation = new Simulation(world, () => 0.99);
        const result = simulation.runTick();

        const miraDecision = result.decisions.find((decision) => decision.agentId === "agent-mira");

        expect(miraDecision?.status).toBe("EXECUTED");
        expect(miraDecision?.action).toEqual({
            type: "BUY_FROM_TOWN",
            agentId: "agent-mira",
            quantity: 10,
        });

        const mira = findAgent(result.world, "agent-mira");
        expect(mira.cash).toBe(170);
        expect(mira.inventory.food).toBe(10);
        expect(mira.reputation).toBe(50);
    });

    it("records a reputation gain without calling it a penalty", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-bram").inventory.food = 20;

        const simulation = new Simulation(world, () => 0.99);
        const result = simulation.advanceTick([
            {
                action: { type: "SELL_TO_TOWN", agentId: "agent-bram", quantity: 20 },
                rationale: "Bram sells a full block of 20 food.",
            },
        ]);

        const decision = result.decisions[0];
        expect(decision.status).toBe("EXECUTED");
        expect(decision.reputationBefore).toBe(50);
        expect(decision.reputationAfter).toBe(51);
        expect(decision.reputationPenalty).toBe(0);
        expect(decision.outcomeMessage).toContain("Reputation +1");
    });

    it("records land bought from the town in the decision", () => {
        const world = createInitialWorld();
        findAgent(world, "agent-cora").cash = 300;
        findAgent(world, "agent-cora").land = 0;

        const simulation = new Simulation(world);
        const result = simulation.advanceTick([
            {
                action: { type: "BUY_LAND", agentId: "agent-cora", units: 1 },
                rationale: "Cora buys land to grow food.",
            },
        ]);

        const decision = result.decisions[0];
        expect(decision.status).toBe("EXECUTED");
        expect(decision.cashBefore).toBe(300);
        expect(decision.cashAfter).toBe(50);
        expect(decision.landBefore).toBe(0);
        expect(decision.landAfter).toBe(1);
        expect(result.world.town.land).toBe(99);
        expect(result.world.town.cash).toBe(10_250);
    });

    it("records a failed purchase without changing anything", () => {
        const simulation = new Simulation(createInitialWorld());

        const result = simulation.advanceTick([
            {
                action: { type: "BUY_FROM_TOWN", agentId: "agent-cora", quantity: 1_000 },
                rationale: "Cora tries to buy more food than is affordable.",
            },
        ]);

        const cora = findAgent(result.world, "agent-cora");
        expect(result.decisions[0].status).toBe("SETTLEMENT_FAILED");
        expect(result.decisions[0].reputationPenalty).toBe(0);
        expect(cora.cash).toBe(400);
        expect(cora.inventory.food).toBe(10);
        expect(result.world.town).toEqual(createInitialWorld().town);
    });

    describe("finishing a hired job", () => {
        function hire(paymentDecider: PaymentDecider) {
            const brain: AgentBrain = (agent, world) => {
                if (agent.id === "agent-cora" && world.tick === 1) {
                    return {
                        action: { type: "POST_JOB", agentId: agent.id, units: 2, payment: 30 },
                        rationale: "hire",
                    };
                }
                if (agent.id === "agent-bram" && world.tick === 2) {
                    return {
                        action: { type: "ACCEPT_JOB", agentId: agent.id, jobId: "job-1" },
                        rationale: "work",
                    };
                }
                return { action: { type: "WAIT", agentId: agent.id }, rationale: "wait" };
            };
            return new Simulation(createInitialWorld(), () => 0.99, brain, paymentDecider);
        }

        function runTo(simulation: Simulation, lastTick: number) {
            const results = [];
            while (simulation.getWorld().tick < lastTick) {
                results.push(simulation.runTick());
            }
            return results;
        }

        it("settles the job at harvest and reports it in the tick result", () => {
            const simulation = hire(() => ({ pay: true, rationale: "pays" }));
            const results = runTo(simulation, 12);
            const result = results[results.length - 1];

            expect(results.slice(0, -1).every((tick) => tick.jobCompletions.length === 0)).toBe(
                true,
            );
            expect(result.harvests.map((harvest) => harvest.jobId)).toEqual(["job-1"]);
            expect(result.jobCompletions).toMatchObject([
                { jobId: "job-1", ownerId: "agent-cora", workerId: "agent-bram", outcome: "PAID" },
            ]);
            expect(findAgent(result.world, "agent-bram").cash).toBe(430);
            expect(findAgent(result.world, "agent-bram").reputation).toBe(51);
            expect(findAgent(result.world, "agent-cora").inventory.food).toBe(10 + 40);
            expect(result.world.jobs[0]).toMatchObject({
                status: "COMPLETED",
                outcome: "PAID",
                completedTick: 12,
            });
        });

        it("lets an owner walk away from paying, at a reputation cost", () => {
            const simulation = hire(() => ({ pay: false, rationale: "keeps it" }));
            const results = runTo(simulation, 12);
            const result = results[results.length - 1];

            expect(result.jobCompletions[0].outcome).toBe("REFUSED");
            expect(findAgent(result.world, "agent-bram").cash).toBe(400);
            expect(findAgent(result.world, "agent-cora").reputation).toBe(40);
        });
    });

    it("lets workers turn down an employer who has refused to pay before", () => {
        const world = createInitialWorld();
        const mira = findAgent(world, "agent-mira");
        mira.land = 1;
        mira.reputation = 5;
        mira.cash = 100;
        findAgent(world, "agent-bram").inventory.food = 0;
        findAgent(world, "agent-bram").cash = 100;
        findAgent(world, "agent-cora").land = 0;
        world.jobs.push({
            id: "job-1",
            ownerId: "agent-mira",
            units: 1,
            payment: 15,
            postedTick: 0,
            status: "OPEN",
            workerId: null,
            productionId: null,
            outcome: null,
            completedTick: null,
        });
        world.nextJobId = 2;
        const simulation = new Simulation(world, () => 0.99);

        const result = simulation.runTick();
        const bram = result.decisions.find((d) => d.agentId === "agent-bram");

        expect(bram?.action.type).toBe("WAIT");
        expect(bram?.rationale).toContain("no job");
        expect(result.world.jobs[0].workerId).toBeNull();

        const miraDecision = result.decisions.find((d) => d.agentId === "agent-mira");
        expect(miraDecision?.action.type).toBe("CANCEL_JOB");
        expect(result.world.jobs[0].status).toBe("CANCELLED");
    });

    it("lets an owner cancel a job once its falling reputation scares workers off", () => {
        const world = createInitialWorld();
        const mira = findAgent(world, "agent-mira");
        mira.cash = 200;
        mira.land = 1;
        findAgent(world, "agent-cora").land = 0;
        const simulation = new Simulation(world, () => 0.99);

        const posted = simulation.runTick();
        expect(posted.decisions.find((d) => d.agentId === "agent-mira")?.action.type).toBe(
            "POST_JOB",
        );

        let cancelled;
        for (let tick = 2; tick <= 10 && !cancelled; tick++) {
            const result = simulation.runTick();
            cancelled = result.decisions.find(
                (d) => d.agentId === "agent-mira" && d.action.type === "CANCEL_JOB",
            );
        }

        expect(cancelled?.status).toBe("EXECUTED");
        expect(simulation.getWorld().jobs[0].status).toBe("CANCELLED");
    });
});
