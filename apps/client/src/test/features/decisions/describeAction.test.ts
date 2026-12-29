import { describe, expect, it } from "vitest";
import { describeAction } from "../../../features/decisions/describeAction";

describe("describeAction", () => {
    it.each([
        [{ type: "SELL_TO_SYSTEM", agentId: "a", quantity: 5 }, "Sell 5 food units to the system"],
        [
            { type: "BUY_FROM_SYSTEM", agentId: "a", quantity: 10 },
            "Buy 10 food units from the system",
        ],
        [{ type: "BUY_LAND", agentId: "a", units: 1 }, "Buy 1 land units from the system"],
        [{ type: "START_FARMING", agentId: "a", units: 3 }, "Farm 3 land units"],
        [
            { type: "POST_JOB", agentId: "a", units: 2, payment: 30 },
            "Post a job to farm 2 land for 30 cash",
        ],
        [{ type: "CANCEL_JOB", agentId: "a", jobId: "job-4" }, "Cancel job-4"],
        [{ type: "ACCEPT_JOB", agentId: "a", jobId: "job-4" }, "Take job-4"],
        [{ type: "WAIT", agentId: "a" }, "Wait"],
    ] as const)("describes %o", (action, expected) => {
        expect(describeAction(action)).toBe(expected);
    });
});
