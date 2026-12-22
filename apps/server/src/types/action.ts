export interface SellToSystemAction {
    type: "SELL_TO_SYSTEM";
    agentId: string;
    quantity: number;
}

export interface WaitAction {
    type: "WAIT";
    agentId: string;
}

export type AgentAction = SellToSystemAction | WaitAction;

export interface ActionProposal {
    action: AgentAction;
    rationale: string;
}

