import type { DecisionStatus } from "../../types/decision";

type StatusStyle = {
    badge: string;
    accent: string;
    hoverBorder: string;
    explanation: string;
};

export const decisionStatusStyles: Record<DecisionStatus, StatusStyle> = {
    EXECUTED: {
        badge: "border-emerald-800/70 bg-emerald-950/50 text-emerald-400",
        accent: "bg-emerald-500",
        hoverBorder: "hover:border-emerald-800/80",
        explanation: "The proposed action was executed.",
    },
    REJECTED: {
        badge: "border-amber-800/70 bg-amber-950/50 text-amber-400",
        accent: "bg-amber-500",
        hoverBorder: "hover:border-amber-800/80",
        explanation: "The policy engine rejected the proposed action.",
    },
    SETTLEMENT_FAILED: {
        badge: "border-red-800/70 bg-red-950/50 text-red-400",
        accent: "bg-red-500",
        hoverBorder: "hover:border-red-800/80",
        explanation: "The action could not be settled successfully.",
    },
};
