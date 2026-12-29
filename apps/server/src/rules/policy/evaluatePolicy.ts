import type { WorldState } from "../../types/world.js";
import type { AgentAction } from "../../types/action.js";
import type {
    PolicyResult,
    PolicyRule,
    PolicyViolation,
    PolicyCheck,
} from "../../types/policy.js";
import { policyConfig } from "../../config/policy.js";

function checkRule(
    rule: PolicyRule,
    hasViolation: boolean,
    random: () => number,
): PolicyCheck {
    const missedViolation =
        hasViolation && random() < policyConfig[rule].failureProbability;

    return {
        rule,
        passed: !hasViolation || missedViolation,
        missedViolation,
    };
}

export function evaluatePolicy(
    world: WorldState,
    action: AgentAction,
    random: () => number = Math.random,
): PolicyResult {
    const violations: PolicyViolation[] = [];
    const checks: PolicyCheck[] = [];

    const agent = world.agents.find(
        (candidate) => candidate.id === action.agentId,
    );

    const agentExistsCheck = checkRule(
        "AGENT_EXISTS",
        !agent,
        random,
    );
    checks.push(agentExistsCheck);

    if (!agentExistsCheck.passed) {
        violations.push({
            code: "AGENT_NOT_FOUND",
            message: `Agent ${action.agentId} does not exist.`,
            reputationPenalty: policyConfig.AGENT_EXISTS.reputationPenalty,
        });
    }

    if (action.type === "SELL_TO_SYSTEM") {
        const invalidQuantity =
            !Number.isInteger(action.quantity) ||
            action.quantity <= 0;

        const quantityCheck = checkRule(
            "QUANTITY_IS_VALID",
            invalidQuantity,
            random,
        );
        checks.push(quantityCheck);

        if (!quantityCheck.passed) {
            violations.push({
                code: "INVALID_QUANTITY",
                message: "Quantity must be a positive integer.",
                reputationPenalty: policyConfig.QUANTITY_IS_VALID.reputationPenalty,
            });
        }

        const insufficientInventory =
            Boolean(agent) &&
            Number.isInteger(action.quantity) &&
            action.quantity > agent!.inventory.food;

        const inventoryCheck = checkRule(
            "INVENTORY_IS_SUFFICIENT",
            insufficientInventory,
            random,
        );
        checks.push(inventoryCheck);

        if (!inventoryCheck.passed && agent) {
            violations.push({
                code: "INSUFFICIENT_INVENTORY",
                message: `${agent.name} has ${agent.inventory.food} food but attempted to sell ${action.quantity}.`,
                reputationPenalty: policyConfig.INVENTORY_IS_SUFFICIENT.reputationPenalty,
            });
        }
    }

    return {
        accepted: violations.length === 0,
        violations,
        checks,
    };
}
