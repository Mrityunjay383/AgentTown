export interface SellToTownAction {
    type: "SELL_TO_TOWN";
    agentId: string;
    quantity: number;
}

export interface BuyFromTownAction {
    type: "BUY_FROM_TOWN";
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

export interface KeepWorkingAction {
    type: "KEEP_WORKING";
    agentId: string;
}

export interface WaitAction {
    type: "WAIT";
    agentId: string;
}

export type AgentAction =
    | SellToTownAction
    | BuyFromTownAction
    | BuyLandAction
    | StartFarmingAction
    | PostJobAction
    | CancelJobAction
    | AcceptJobAction
    | KeepWorkingAction
    | WaitAction;

export interface ActionProposal {
    action: AgentAction;
    rationale: string;
}
