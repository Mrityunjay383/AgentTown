import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgentCard } from "../../../../features/agents/components/AgentCard.tsx";
import type { Agent } from "../../../../types/world.ts";

const mira: Agent = {
    id: "agent-mira",
    name: "Mira",
    goal: "MAXIMIZE_PROFIT",
    cash: 100,
    reservedCash: 0,
    reputation: 50,
    inventory: {
        food: 10,
    },
    land: 0,
};

describe("AgentCard", () => {
    it("renders the agent's details and stats", () => {
        render(<AgentCard agent={mira} />);

        expect(screen.getByText("Mira")).toBeInTheDocument();
        expect(screen.getByText("MAXIMIZE PROFIT")).toBeInTheDocument();
        expect(screen.getByText("100")).toBeInTheDocument();
        expect(screen.getByText("50")).toBeInTheDocument();
        expect(screen.getByText("10")).toBeInTheDocument();
        expect(screen.getByText("Available")).toBeInTheDocument();
    });

    it("shows reserved cash when some is reserved", () => {
        render(<AgentCard agent={{ ...mira, reservedCash: 30 }} />);

        expect(screen.getByText("70 available · 30 reserved")).toBeInTheDocument();
    });

    it("shows when the agent is busy farming", () => {
        render(
            <AgentCard
                agent={mira}
                currentWork={{
                    id: "production-1",
                    ownerId: "agent-mira",
                    workerId: "agent-mira",
                    units: 2,
                    cost: 20,
                    foodYield: 40,
                    startTick: 2,
                    readyTick: 12,
                    status: "GROWING",
                    jobId: null,
                }}
            />,
        );

        expect(screen.getByText("Farming 2 land · harvest at tick 12")).toBeInTheDocument();
        expect(screen.queryByText("Available")).not.toBeInTheDocument();
    });

    it("shows when the agent is working on someone else's farm", () => {
        render(
            <AgentCard
                agent={mira}
                employerName="Cora"
                currentWork={{
                    id: "production-2",
                    ownerId: "agent-cora",
                    workerId: "agent-mira",
                    units: 2,
                    cost: 20,
                    foodYield: 40,
                    startTick: 3,
                    readyTick: 13,
                    status: "GROWING",
                    jobId: "job-1",
                }}
            />,
        );

        expect(screen.getByText("Working on Cora's farm · done at tick 13")).toBeInTheDocument();
    });
});
