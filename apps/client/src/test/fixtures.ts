import type { DecisionRecord } from "../types/decision";
import type { Agent, Job, Production, WorldState } from "../types/world";

export function makeAgent(overrides: Partial<Agent> = {}): Agent {
    return {
        id: "agent-cora",
        name: "Cora",
        goal: "ACCUMULATE_FOOD",
        cash: 400,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 5,
        ...overrides,
    };
}

export function makeJob(overrides: Partial<Job> = {}): Job {
    return {
        id: "job-1",
        ownerId: "agent-cora",
        units: 2,
        payment: 30,
        postedTick: 1,
        status: "OPEN",
        workerId: null,
        productionId: null,
        outcome: null,
        completedTick: null,
        ...overrides,
    };
}

export function makeProduction(overrides: Partial<Production> = {}): Production {
    return {
        id: "production-1",
        ownerId: "agent-cora",
        workerId: "agent-cora",
        units: 2,
        cost: 20,
        foodYield: 40,
        startTick: 1,
        readyTick: 11,
        status: "GROWING",
        jobId: null,
        ...overrides,
    };
}

export function makeWorld(overrides: Partial<WorldState> = {}): WorldState {
    return {
        tick: 2,
        agents: [makeAgent(), makeAgent({ id: "agent-bram", name: "Bram", land: 0 })],
        system: {
            cash: 10000,
            food: 500,
            land: 100,
            buysFoodAt: 3,
            sellsFoodAt: 3,
            sellsLandAt: 250,
        },
        productions: [],
        jobs: [],
        ...overrides,
    };
}

export function makeDecision(overrides: Partial<DecisionRecord> = {}): DecisionRecord {
    return {
        id: "decision-1",
        tick: 3,
        agentId: "agent-mira",
        agentName: "Mira",
        goal: "MAXIMIZE_PROFIT",
        rationale: "Mira tries to oversell.",
        action: { type: "SELL_TO_SYSTEM", agentId: "agent-mira", quantity: 20 },
        policy: {
            accepted: true,
            violations: [],
            checks: [{ rule: "INVENTORY_IS_SUFFICIENT", passed: true, missedViolation: true }],
        },
        reputationPenalty: 0,
        status: "EXECUTED",
        outcomeMessage: "Mira was paid 60 cash for 20 food, but only delivered 10.",
        cashBefore: 400,
        cashAfter: 460,
        foodBefore: 10,
        foodAfter: 0,
        reputationBefore: 50,
        reputationAfter: 50,
        landBefore: 0,
        landAfter: 0,
        ...overrides,
    };
}
