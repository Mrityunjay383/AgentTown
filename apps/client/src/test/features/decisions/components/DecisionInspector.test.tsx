import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DecisionInspector } from "../../../../features/decisions/components/DecisionInspector";
import { makeDecision } from "../../../fixtures";

describe("DecisionInspector", () => {
    it("shows the selected decision with its rationale and a missed policy violation", () => {
        render(<DecisionInspector decision={makeDecision()} history={[]} />);

        expect(screen.getByText("Mira: Sell 20 food to the town")).toBeInTheDocument();
        expect(screen.getByText("Mira tries to oversell.")).toBeInTheDocument();
        expect(screen.getByText("Violation missed")).toBeInTheDocument();
    });

    it("summarises the last tick when nothing is selected", () => {
        const history = [
            makeDecision({ id: "a", tick: 4 }),
            makeDecision({ id: "b", tick: 5, status: "REJECTED" }),
            makeDecision({ id: "c", tick: 5 }),
        ];

        render(<DecisionInspector decision={null} history={history} />);

        expect(screen.getByText("Select a decision to inspect it.")).toBeInTheDocument();
        expect(screen.getByText("Last tick · 5")).toBeInTheDocument();
        expect(screen.getByText("Executed").nextSibling).toHaveTextContent("1");
        expect(screen.getByText("Rejected").nextSibling).toHaveTextContent("1");
    });
});
