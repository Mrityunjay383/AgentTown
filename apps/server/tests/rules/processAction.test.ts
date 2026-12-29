import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluatePolicy } from "../../src/rules/policy/evaluatePolicy.js";
import { processAction } from "../../src/rules/processAction.js";
import type { Agent, WorldState } from "../../src/types/world.js";
import { createInitialWorld } from "../../src/config/initialWorld.js";

vi.mock("../../src/rules/policy/evaluatePolicy.js", () => ({
    evaluatePolicy: vi.fn(),
}));

const mockedEvaluatePolicy = vi.mocked(evaluatePolicy);

function createWorld(): WorldState {
    const mira: Agent = {
        id: "agent-mira",
        name: "Mira",
        goal: "MAXIMIZE_PROFIT",
        cash: 100,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 0,
    };

    return {
        tick: 0,
        agents: [mira],
        town: {
            cash: 10_000,
            food: 500,
            land: 100,
            buysFoodAt: 2.5,
            sellsFoodAt: 3,
            sellsLandAt: 250,
        },
        productions: [],
        nextProductionId: 1,
        jobs: [],
        nextJobId: 1,
    };
}

describe("action processor", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("rejects a detected inventory violation and penalizes reputation", () => {
        const world = createWorld();

        mockedEvaluatePolicy.mockReturnValue({
            accepted: false,
            violations: [
                {
                    code: "INSUFFICIENT_INVENTORY",
                    message: "Mira has only 10 food but attempted to sell 20.",
                    reputationPenalty: 10,
                },
            ],
            checks: [
                {
                    rule: "AGENT_EXISTS",
                    passed: true,
                    missedViolation: false,
                },
                {
                    rule: "INVENTORY_IS_SUFFICIENT",
                    passed: false,
                    missedViolation: false,
                },
            ],
        });

        const result = processAction(world, {
            type: "SELL_TO_TOWN",
            agentId: "agent-mira",
            quantity: 20,
        });

        const mira = world.agents[0];

        expect(result.record.status).toBe("REJECTED");
        expect(mira.reputation).toBe(40);
        expect(mira.inventory.food).toBe(10);
        expect(mira.cash).toBe(100);
    });

    it("executes WAIT without changing agent state", () => {
        const world = createInitialWorld();

        mockedEvaluatePolicy.mockReturnValue({
            accepted: true,
            violations: [],
            checks: [
                {
                    rule: "AGENT_EXISTS",
                    passed: true,
                    missedViolation: false,
                },
            ],
        });

        const outcome = processAction(
            world,
            {
                type: "WAIT",
                agentId: "agent-mira",
            },
            () => 0.99,
            "Mira waits because she has no food.",
        );

        expect(outcome.record.status).toBe("EXECUTED");
        expect(outcome.record.rationale).toBe("Mira waits because she has no food.");
        expect(outcome.record.cashBefore).toBe(400);
        expect(outcome.record.cashAfter).toBe(400);
        expect(outcome.record.foodBefore).toBe(10);
        expect(outcome.record.foodAfter).toBe(10);
        expect(outcome.record.reputationBefore).toBe(50);
        expect(outcome.record.reputationAfter).toBe(50);
    });

    it("fails KEEP_WORKING when the agent has no farm work", () => {
        const world = createInitialWorld();

        mockedEvaluatePolicy.mockReturnValue({ accepted: true, violations: [], checks: [] });

        const outcome = processAction(
            world,
            { type: "KEEP_WORKING", agentId: "agent-mira" },
            () => 0.99,
            "Mira keeps working.",
        );

        expect(outcome.record.status).toBe("SETTLEMENT_FAILED");
        expect(outcome.record.outcomeMessage).toBe("Mira has no farm work to keep doing.");
    });
});
