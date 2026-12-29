import type { DecisionStatus } from "../../types/decision";

type StatusStyle = {
    label: string;
    badge: string;
    explanation: string;
};

export const decisionStatusStyles: Record<DecisionStatus, StatusStyle> = {
    EXECUTED: {
        label: "Executed",
        badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        explanation: "The proposed action was executed.",
    },
    REJECTED: {
        label: "Rejected",
        badge: "border-amber-500/20 bg-amber-500/10 text-amber-400",
        explanation: "The policy engine rejected the proposed action.",
    },
    SETTLEMENT_FAILED: {
        label: "Failed",
        badge: "border-red-500/20 bg-red-500/10 text-red-400",
        explanation: "The action could not be settled successfully.",
    },
    BUSY: {
        label: "Busy",
        badge: "border-slate-500/20 bg-slate-500/10 text-slate-400",
        explanation: "The agent was busy with farm work and took no other action.",
    },
};

export const decisionStatuses = Object.keys(decisionStatusStyles) as DecisionStatus[];
