import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DecisionHistory } from "../../../../features/decisions/components/DecisionHistory";
import type { DecisionRecord } from "../../../../types/decision";

function decision(overrides: Partial<DecisionRecord> = {}): DecisionRecord {
    return {
        id: "decision-1",
        tick: 3,
        agentId: "agent-mira",
        agentName: "Mira",
        goal: "MAXIMIZE_PROFIT",
        rationale: "Mira tries to oversell.",
        action: { type: "SELL_TO_SYSTEM", agentId: "agent-mira", quantity: 20 },
        policy: {
            accepted: true,
            violations: [],
            checks: [{ rule: "INVENTORY_IS_SUFFICIENT", passed: true, missedViolation: true }],
        },
        reputationPenalty: 0,
        status: "EXECUTED",
        outcomeMessage: "Mira was paid 60 cash for 20 food, but only delivered 10.",
        cashBefore: 400,
        cashAfter: 460,
        foodBefore: 10,
        foodAfter: 0,
        reputationBefore: 50,
        reputationAfter: 50,
        landBefore: 0,
        landAfter: 0,
        ...overrides,
    };
}

describe("DecisionHistory", () => {
    it("shows the newest decision first", () => {
        render(
            <DecisionHistory
                history={[decision({ id: "d1", tick: 1 }), decision({ id: "d2", tick: 2 })]}
                isLoading={false}
                error={null}
            />,
        );

        const ticks = screen.getAllByText(/^Tick \d$/).map((element) => element.textContent);
        expect(ticks).toEqual(["Tick 2", "Tick 1"]);
    });

    it("opens the details, showing the action and a missed policy violation", () => {
        render(<DecisionHistory history={[decision()]} isLoading={false} error={null} />);

        fireEvent.click(screen.getByText("Mira tries to oversell."));

        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText("Sell 20 food units to the system")).toBeInTheDocument();
        expect(screen.getByText("VIOLATION MISSED")).toBeInTheDocument();
    });
});
