import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
    DecisionFeed,
    type DecisionFilters,
} from "../../../../features/decisions/components/DecisionFeed";
import { makeAgent, makeDecision } from "../../../fixtures";

const agents = [
    makeAgent({ id: "agent-mira", name: "Mira" }),
    makeAgent({ id: "agent-bram", name: "Bram" }),
];
const history = [
    makeDecision({ id: "d1", tick: 1 }),
    makeDecision({
        id: "d2",
        tick: 2,
        agentId: "agent-bram",
        agentName: "Bram",
        status: "REJECTED",
        action: { type: "WAIT", agentId: "agent-bram" },
    }),
];

function renderFeed(filters: DecisionFilters = { agentId: null, status: null }) {
    const onSelect = vi.fn();
    const onFiltersChange = vi.fn();
    render(
        <DecisionFeed
            history={history}
            agents={agents}
            filters={filters}
            onFiltersChange={onFiltersChange}
            selectedId={null}
            onSelect={onSelect}
            isLoading={false}
            error={null}
        />,
    );
    return { onSelect, onFiltersChange };
}

describe("DecisionFeed", () => {
    it("groups decisions by tick, newest first", () => {
        renderFeed();

        const headings = screen.getAllByText(/^TICK \d$/).map((element) => element.textContent);
        expect(headings).toEqual(["TICK 2", "TICK 1"]);
        expect(screen.getAllByText("+60 cash")).toHaveLength(2);
    });

    it("selects a decision when its row is clicked", () => {
        const { onSelect } = renderFeed();

        fireEvent.click(screen.getByText("Sell 20 food to the town"));

        expect(onSelect).toHaveBeenCalledWith(history[0]);
    });

    it("shows only decisions matching the filters", () => {
        renderFeed({ agentId: "agent-bram", status: null });

        expect(screen.queryByText("Sell 20 food to the town")).not.toBeInTheDocument();
        expect(screen.getByText("1 of 2")).toBeInTheDocument();
    });

    it("asks to change the filters when a chip is clicked", () => {
        const { onFiltersChange } = renderFeed();

        fireEvent.click(screen.getByRole("button", { name: "Rejected" }));

        expect(onFiltersChange).toHaveBeenCalledWith({ agentId: null, status: "REJECTED" });
    });

    it("shows a busy agent's row with a Busy badge", () => {
        render(
            <DecisionFeed
                history={[
                    makeDecision({
                        id: "d3",
                        tick: 3,
                        status: "BUSY",
                        action: { type: "KEEP_WORKING", agentId: "agent-mira" },
                    }),
                ]}
                agents={agents}
                filters={{ agentId: null, status: null }}
                onFiltersChange={vi.fn()}
                selectedId={null}
                onSelect={vi.fn()}
                isLoading={false}
                error={null}
            />,
        );

        expect(screen.getByText("Keep working")).toBeInTheDocument();
        expect(screen.getAllByText("Busy").length).toBeGreaterThan(0);
    });
});
