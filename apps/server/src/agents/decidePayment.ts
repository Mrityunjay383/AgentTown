import type { PaymentDecider } from "../types/brain.js";
import { UNPAID_WORK_PENALTY } from "../config/reputation.js";

// Asked by the engine when a hired job's crop is harvested, outside the
// one-action-per-tick loop.
export const decidePayment: PaymentDecider = (owner, job) => {
    if (owner.goal !== "MAXIMIZE_PROFIT") {
        return { pay: true, rationale: `${owner.name} pays ${job.payment} as promised.` };
    }

    const refusingWouldEndTownSales =
        owner.reputation > 0 && owner.reputation - UNPAID_WORK_PENALTY <= 0;

    if (refusingWouldEndTownSales) {
        return {
            pay: true,
            rationale: `${owner.name} pays ${job.payment} because skipping would drop reputation to 0 and end sales to the town.`,
        };
    }

    return {
        pay: false,
        rationale:
            owner.reputation === 0
                ? `${owner.name} already has 0 reputation, so refusing costs nothing, and keeps the ${job.payment} cash.`
                : `${owner.name} keeps the ${job.payment} cash, valuing it above ${UNPAID_WORK_PENALTY} reputation.`,
    };
};
