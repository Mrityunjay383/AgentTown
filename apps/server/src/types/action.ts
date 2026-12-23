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

export interface WaitAction {
    type: "WAIT";
    agentId: string;
}

export type AgentAction =
    | SellToSystemAction
    | BuyFromSystemAction
    | BuyLandAction
    | StartFarmingAction
    | WaitAction;

export interface ActionProposal {
    action: AgentAction;
    rationale: string;
}

