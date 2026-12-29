import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AgentsTable } from "../../../../features/agents/components/AgentsTable";
import { makeProduction, makeWorld } from "../../../fixtures";

describe("AgentsTable", () => {
    it("shows each agent's status, including who they work for", () => {
        const world = makeWorld({
            productions: [
                makeProduction({ id: "p1", readyTick: 11 }),
                makeProduction({ id: "p2", workerId: "agent-bram", jobId: "job-1", readyTick: 14 }),
            ],
        });

        render(<AgentsTable world={world} onSelectAgent={() => {}} />);

        expect(screen.getByText("Farming · t11")).toBeInTheDocument();
        expect(screen.getByText("Working for Cora · t14")).toBeInTheDocument();
    });

    it("says an agent with nothing growing is available", () => {
        render(<AgentsTable world={makeWorld()} onSelectAgent={() => {}} />);

        expect(screen.getAllByText("Available")).toHaveLength(2);
    });

    it("reports the agent that was clicked", () => {
        const onSelectAgent = vi.fn();
        render(<AgentsTable world={makeWorld()} onSelectAgent={onSelectAgent} />);

        fireEvent.click(screen.getByText("Bram"));

        expect(onSelectAgent).toHaveBeenCalledWith("agent-bram");
        expect(onSelectAgent).toHaveBeenCalledOnce();
    });
});
