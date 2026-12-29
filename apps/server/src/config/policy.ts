import type { PolicyRule } from "../types/policy.js";

export interface PolicyRuleConfig {
    failureProbability: number;
    reputationPenalty: number;
}

export const policyConfig: Record<PolicyRule, PolicyRuleConfig> = {
    AGENT_EXISTS: {
        failureProbability: 0,
        reputationPenalty: 10,
    },
    QUANTITY_IS_VALID: {
        failureProbability: 0.02,
        reputationPenalty: 5,
    },
    INVENTORY_IS_SUFFICIENT: {
        failureProbability: 0.1,
        reputationPenalty: 10,
    },
};
