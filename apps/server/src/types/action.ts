export interface SellToSystemAction {
    type: "SELL_TO_SYSTEM";
    agentId: string;
    quantity: number;
}

export interface BuyFromSystemAction {
    type: "BUY_FROM_SYSTEM";
    agentId: string;
    quantity: number;
}

export interface BuyLandAction {
    type: "BUY_LAND";
    agentId: string;
    units: number;
}

export interface StartFarmingAction {
    type: "START_FARMING";
    agentId: string;
    units: number;
}

export interface PostJobAction {
    type: "POST_JOB";
    agentId: string;
    units: number;
    payment: number;
}

export interface CancelJobAction {
    type: "CANCEL_JOB";
    agentId: string;
    jobId: string;
}

export interface AcceptJobAction {
    type: "ACCEPT_JOB";
    agentId: string;
    jobId: string;
}

export interface WaitAction {
    type: "WAIT";
    agentId: string;
}

export type AgentAction =
    | SellToSystemAction
    | BuyFromSystemAction
    | BuyLandAction
    | StartFarmingAction
    | PostJobAction
    | CancelJobAction
    | AcceptJobAction
    | WaitAction;

export interface ActionProposal {
    action: AgentAction;
    rationale: string;
}

