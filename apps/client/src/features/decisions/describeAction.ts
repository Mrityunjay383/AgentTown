import type { AgentAction } from "../../types/decision";

type ActionOfType<T extends AgentAction["type"]> = Extract<AgentAction, { type: T }>;

const describers: { [T in AgentAction["type"]]: (action: ActionOfType<T>) => string } = {
    SELL_TO_SYSTEM: (action) => `Sell ${action.quantity} food units to the system`,
    BUY_FROM_SYSTEM: (action) => `Buy ${action.quantity} food units from the system`,
    BUY_LAND: (action) => `Buy ${action.units} land units from the system`,
    START_FARMING: (action) => `Farm ${action.units} land units`,
    POST_JOB: (action) => `Post a job to farm ${action.units} land for ${action.payment} cash`,
    CANCEL_JOB: (action) => `Cancel ${action.jobId}`,
    ACCEPT_JOB: (action) => `Take ${action.jobId}`,
    WAIT: () => "Wait",
};

export function describeAction(action: AgentAction): string {
    const describe = describers[action.type] as (action: AgentAction) => string;
    return describe(action);
}
