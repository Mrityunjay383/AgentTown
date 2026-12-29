import {randomUUID} from "node:crypto";
import type {WorldState} from "../types/world.js";
import type {AgentAction} from "../types/action.js";
import type {PolicyResult} from "../types/policy.js";
import type {DecisionRecord, DecisionStatus} from "../types/decision.js";
import {evaluateAction} from "./policy/policyEvaluator.js";
import {settleSystemSale} from "./town/systemSale.js";
import {settleSystemPurchase} from "./town/systemPurchase.js";
import {settleLandPurchase} from "./town/landPurchase.js";
import {findCurrentWork, startFarming} from "./farming/farming.js";
import {acceptJob, cancelJob, postJob} from "./jobs/jobs.js";

export interface ActionOutcome {
    record: DecisionRecord;
}

function createRecord(
    world: WorldState,
    action: AgentAction,
    policy: PolicyResult,
    status: DecisionStatus,
    message: string,
    agentName: string,
    goal: string,
    rationale: string,
    before: {
        cash: number;
        food: number;
        reputation: number;
        land: number;
    },
    agent?: WorldState["agents"][number],
): DecisionRecord {
    return {
        id: randomUUID(),
        tick: world.tick,
        agentId: action.agentId,
        agentName,
        goal,
        rationale,
        action,
        policy,
        reputationPenalty: Math.max(0, before.reputation - (agent?.reputation ?? before.reputation)),
        status,
        outcomeMessage: message,
        cashBefore: before.cash,
        cashAfter: agent?.cash ?? before.cash,
        foodBefore: before.food,
        foodAfter: agent?.inventory.food ?? before.food,
        reputationBefore: before.reputation,
        reputationAfter: agent?.reputation ?? before.reputation,
        landBefore: before.land,
        landAfter: agent?.land ?? before.land,
    };
}

export function processAction(
    world: WorldState, action: AgentAction, random: () => number = Math.random, rationale = "No agent rationale supplied yet"
): ActionOutcome {
    const agent = world.agents.find(
        (candidate) => candidate.id === action.agentId,
    );

    const before = {
        cash: agent?.cash ?? 0,
        food: agent?.inventory.food ?? 0,
        reputation: agent?.reputation ?? 0,
        land: agent?.land ?? 0,
    };

    const policy = evaluateAction(world, action, random);

    if (!policy.accepted) {
        if (agent) {
            const totalPenalty = policy.violations.reduce(
                (total, violation) => total + violation.reputationPenalty,
                0,
            );

            agent.reputation = Math.max(
                0,
                agent.reputation - totalPenalty,
            );
        }

        return {
            record: createRecord(
                world,
                action,
                policy,
                "REJECTED",
                "Action rejected by the policy engine.",
                agent?.name ?? "Unknown agent",
                agent?.goal ?? "UNKNOWN",
                rationale,
                before,
                agent,
            ),
        };
    }

    if (!agent) {
        return {
            record: createRecord(
                world,
                action,
                {
                    accepted: false,
                    violations: [],
                    checks: [],
                },
                "REJECTED",
                "Execution denied: agent does not exist.",
                "Unknown agent",
                "UNKNOWN",
                rationale,
                before,
            ),
        };
    }

    const currentWork = findCurrentWork(world, agent.id);

    if (currentWork) {
        return {
            record: createRecord(
                world,
                action,
                policy,
                "SETTLEMENT_FAILED",
                `${agent.name} is busy farming until tick ${currentWork.readyTick} and cannot act.`,
                agent.name,
                agent.goal,
                rationale,
                before,
                agent,
            ),
        };
    }

    if (
        action.type === "START_FARMING" ||
        action.type === "POST_JOB" ||
        action.type === "CANCEL_JOB" ||
        action.type === "ACCEPT_JOB"
    ) {
        const result =
            action.type === "START_FARMING"
                ? startFarming(world, agent, action)
                : action.type === "POST_JOB"
                    ? postJob(world, agent, action)
                    : action.type === "CANCEL_JOB"
                        ? cancelJob(world, agent, action)
                        : acceptJob(world, agent, action);

        return {
            record: createRecord(
                world,
                action,
                policy,
                result.executed ? "EXECUTED" : "SETTLEMENT_FAILED",
                result.message,
                agent.name,
                agent.goal,
                rationale,
                before,
                agent,
            ),
        };
    }

    if (
        action.type === "SELL_TO_SYSTEM" ||
        action.type === "BUY_FROM_SYSTEM" ||
        action.type === "BUY_LAND"
    ) {
        const settlement =
            action.type === "SELL_TO_SYSTEM"
                ? settleSystemSale(agent, world.system, action)
                : action.type === "BUY_FROM_SYSTEM"
                    ? settleSystemPurchase(agent, world.system, action)
                    : settleLandPurchase(agent, world.system, action);

        return {
            record: createRecord(
                world,
                action,
                policy,
                settlement.executed ? "EXECUTED" : "SETTLEMENT_FAILED",
                settlement.message,
                agent.name,
                agent.goal,
                rationale,
                before,
                agent,
            ),
        };
    }

    if (action.type === "WAIT") {
        return {
            record: createRecord(
                world,
                action,
                policy,
                "EXECUTED",
                `${agent.name} waits. No resources were changed.`,
                agent.name,
                agent.goal,
                rationale,
                before,
                agent,
            ),
        };
    }

    return {
        record: createRecord(
            world,
            action,
            policy,
            "SETTLEMENT_FAILED",
            "Unsupported action.",
            agent.name,
            agent.goal,
            rationale,
            before,
            agent,
        ),
    };
}
