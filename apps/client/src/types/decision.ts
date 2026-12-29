export type AgentAction =
    | { type: "SELL_TO_TOWN"; agentId: string; quantity: number }
    | { type: "BUY_FROM_TOWN"; agentId: string; quantity: number }
    | { type: "BUY_LAND"; agentId: string; units: number }
    | { type: "START_FARMING"; agentId: string; units: number }
    | { type: "POST_JOB"; agentId: string; units: number; payment: number }
    | { type: "CANCEL_JOB"; agentId: string; jobId: string }
    | { type: "ACCEPT_JOB"; agentId: string; jobId: string }
    | { type: "KEEP_WORKING"; agentId: string }
    | { type: "WAIT"; agentId: string };

export type PolicyCheck = {
    rule: string;
    passed: boolean;
    missedViolation: boolean;
};

export type PolicyViolation = {
    code: string;
    message: string;
    reputationPenalty: number;
};

export type PolicyResult = {
    accepted: boolean;
    violations: PolicyViolation[];
    checks: PolicyCheck[];
};

export type DecisionStatus = "REJECTED" | "EXECUTED" | "SETTLEMENT_FAILED" | "BUSY";

export interface DecisionRecord {
    id: string;
    tick: number;
    agentId: string;
    agentName: string;
    goal: string;
    rationale: string;
    action: AgentAction;
    policy: PolicyResult;
    reputationPenalty: number;
    status: DecisionStatus;
    outcomeMessage: string;
    cashBefore: number;
    cashAfter: number;
    foodBefore: number;
    foodAfter: number;
    reputationBefore: number;
    reputationAfter: number;
    landBefore: number;
    landAfter: number;
}
