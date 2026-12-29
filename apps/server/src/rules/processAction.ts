import { randomUUID } from "node:crypto";
import type { Agent, WorldState } from "../types/world.js";
import type { AgentAction } from "../types/action.js";
import type { PolicyResult } from "../types/policy.js";
import type { DecisionRecord, DecisionStatus } from "../types/decision.js";
import { evaluatePolicy } from "./policy/evaluatePolicy.js";
import { sellFoodToTown } from "./town/sellFood.js";
import { buyFoodFromTown } from "./town/buyFood.js";
import { buyLandFromTown } from "./town/buyLand.js";
import { describeWork, findCurrentWork, startFarming } from "./farming/farming.js";
import { acceptJob, cancelJob, postJob } from "./jobs/jobs.js";

export interface ActionOutcome {
    record: DecisionRecord;
}

interface RuleResult {
    executed: boolean;
    message: string;
}

type ActionOfType<T extends AgentAction["type"]> = Extract<AgentAction, { type: T }>;

type ActionHandlers = {
    [T in AgentAction["type"]]: (
        world: WorldState,
        agent: Agent,
        action: ActionOfType<T>,
    ) => RuleResult;
};

const actionHandlers: ActionHandlers = {
    SELL_TO_TOWN: (world, agent, action) => sellFoodToTown(agent, world.town, action),
    BUY_FROM_TOWN: (world, agent, action) => buyFoodFromTown(agent, world.town, action),
    BUY_LAND: (world, agent, action) => buyLandFromTown(agent, world.town, action),
    START_FARMING: (world, agent, action) => startFarming(world, agent, action),
    POST_JOB: (world, agent, action) => postJob(world, agent, action),
    CANCEL_JOB: (world, agent, action) => cancelJob(world, agent, action),
    ACCEPT_JOB: (world, agent, action) => acceptJob(world, agent, action),
    KEEP_WORKING: (_world, agent) => ({
        executed: false,
        message: `${agent.name} has no farm work to keep doing.`,
    }),
    WAIT: (_world, agent) => ({
        executed: true,
        message: `${agent.name} waits. No resources were changed.`,
    }),
};

function runHandler(world: WorldState, agent: Agent, action: AgentAction): RuleResult {
    const handler = actionHandlers[action.type] as (
        world: WorldState,
        agent: Agent,
        action: AgentAction,
    ) => RuleResult;

    return handler(world, agent, action);
}

interface Resources {
    cash: number;
    food: number;
    reputation: number;
    land: number;
}

function resourcesOf(agent: Agent | undefined): Resources {
    return {
        cash: agent?.cash ?? 0,
        food: agent?.inventory.food ?? 0,
        reputation: agent?.reputation ?? 0,
        land: agent?.land ?? 0,
    };
}

interface RecordInput {
    world: WorldState;
    action: AgentAction;
    agent: Agent | undefined;
    before: Resources;
    policy: PolicyResult;
    status: DecisionStatus;
    message: string;
    rationale: string;
}

function createRecord(input: RecordInput): DecisionRecord {
    const { world, action, agent, before, policy, status, message, rationale } = input;
    const after = agent ? resourcesOf(agent) : before;

    return {
        id: randomUUID(),
        tick: world.tick,
        agentId: action.agentId,
        agentName: agent?.name ?? "Unknown agent",
        goal: agent?.goal ?? "UNKNOWN",
        rationale,
        action,
        policy,
        reputationPenalty: Math.max(0, before.reputation - after.reputation),
        status,
        outcomeMessage: message,
        cashBefore: before.cash,
        cashAfter: after.cash,
        foodBefore: before.food,
        foodAfter: after.food,
        reputationBefore: before.reputation,
        reputationAfter: after.reputation,
        landBefore: before.land,
        landAfter: after.land,
    };
}

function applyPolicyPenalty(agent: Agent | undefined, policy: PolicyResult): void {
    if (!agent) return;

    const totalPenalty = policy.violations.reduce(
        (total, violation) => total + violation.reputationPenalty,
        0,
    );
    agent.reputation = Math.max(0, agent.reputation - totalPenalty);
}

// Every proposed action passes four gates, in order:
//   1. policy   - the checks that can miss (and cost reputation when they catch you)
//   2. agent    - the agent must exist
//   3. busy     - an agent farming until harvest cannot act
//   4. rules    - the action's own rule settles it strictly, or fails it
export function processAction(
    world: WorldState,
    action: AgentAction,
    random: () => number = Math.random,
    rationale = "No agent rationale supplied yet",
): ActionOutcome {
    const agent = world.agents.find((candidate) => candidate.id === action.agentId);
    const before = resourcesOf(agent);
    const record = (policy: PolicyResult, status: DecisionStatus, message: string) => ({
        record: createRecord({ world, action, agent, before, policy, status, message, rationale }),
    });

    const policy = evaluatePolicy(world, action, random);

    if (!policy.accepted) {
        applyPolicyPenalty(agent, policy);
        return record(policy, "REJECTED", "Action rejected by the policy engine.");
    }

    if (!agent) {
        const noPolicy: PolicyResult = { accepted: false, violations: [], checks: [] };
        return record(noPolicy, "REJECTED", "Execution denied: agent does not exist.");
    }

    const currentWork = findCurrentWork(world, agent.id);

    if (currentWork) {
        const work = describeWork(world, agent.id, currentWork);

        if (action.type === "KEEP_WORKING") {
            return record(policy, "BUSY", `${agent.name} keeps ${work}. No resources changed.`);
        }

        return record(policy, "SETTLEMENT_FAILED", `${agent.name} is busy ${work} and cannot act.`);
    }

    const result = runHandler(world, agent, action);
    return record(policy, result.executed ? "EXECUTED" : "SETTLEMENT_FAILED", result.message);
}
