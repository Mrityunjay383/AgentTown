import type { AgentAction } from "../../types/decision";

type ActionOfType<T extends AgentAction["type"]> = Extract<AgentAction, { type: T }>;

const describers: { [T in AgentAction["type"]]: (action: ActionOfType<T>) => string } = {
    SELL_TO_TOWN: (action) => `Sell ${action.quantity} food to the town`,
    BUY_FROM_TOWN: (action) => `Buy ${action.quantity} food from the town`,
    BUY_LAND: (action) => `Buy ${action.units} land from the town`,
    START_FARMING: (action) => `Farm ${action.units} land`,
    POST_JOB: (action) => `Post a job to farm ${action.units} land for ${action.payment} cash`,
    CANCEL_JOB: (action) => `Cancel ${action.jobId}`,
    ACCEPT_JOB: (action) => `Take ${action.jobId}`,
    KEEP_WORKING: () => "Keep working",
    WAIT: () => "Wait",
};

export function describeAction(action: AgentAction): string {
    const describe = describers[action.type] as (action: AgentAction) => string;
    return describe(action);
}
