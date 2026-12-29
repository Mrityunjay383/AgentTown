import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JobBoard } from "../../../../features/jobs/components/JobBoard.tsx";
import type { Agent, Job } from "../../../../types/world.ts";

const cora: Agent = {
    id: "agent-cora",
    name: "Cora",
    goal: "ACCUMULATE_FOOD",
    cash: 400,
    reservedCash: 0,
    reputation: 50,
    inventory: { food: 10 },
    land: 5,
};

const bram: Agent = {
    ...cora,
    id: "agent-bram",
    name: "Bram",
    goal: "MAINTAIN_REPUTATION",
    land: 0,
};

function job(id: string, status: Job["status"], overrides: Partial<Job> = {}): Job {
    return {
        id,
        ownerId: "agent-cora",
        units: 2,
        payment: 25,
        postedTick: 1,
        status,
        workerId: null,
        productionId: null,
        outcome: null,
        completedTick: null,
        ...overrides,
    };
}

describe("JobBoard", () => {
    it("lists only open jobs with the owner's name", () => {
        render(
            <JobBoard agents={[cora]} jobs={[job("job-1", "OPEN"), job("job-2", "CANCELLED")]} />,
        );

        expect(screen.getByText("1 open")).toBeInTheDocument();
        expect(screen.getAllByText("Cora · farm 2 land")).toHaveLength(1);
        expect(screen.getByText("25 cash")).toBeInTheDocument();
    });

    it("says when there are no open jobs", () => {
        render(<JobBoard agents={[cora]} jobs={[]} />);

        expect(screen.getByText("No open farm jobs.")).toBeInTheDocument();
        expect(screen.queryByText("Recently finished")).not.toBeInTheDocument();
    });

    it("shows finished jobs, newest first, with whether the worker was paid", () => {
        const done = { workerId: "agent-bram" };
        render(
            <JobBoard
                agents={[cora, bram]}
                jobs={[
                    job("job-1", "COMPLETED", { ...done, outcome: "PAID", completedTick: 12 }),
                    job("job-2", "COMPLETED", {
                        ...done,
                        outcome: "REFUSED",
                        completedTick: 20,
                        payment: 30,
                    }),
                ]}
            />,
        );

        expect(screen.getByText("Recently finished")).toBeInTheDocument();
        const rows = screen.getAllByText(/Cora → Bram/);
        expect(rows[0]).toHaveTextContent("tick 20");
        expect(rows[1]).toHaveTextContent("tick 12");
        expect(screen.getByText("refused to pay 30")).toBeInTheDocument();
        expect(screen.getByText("paid 25")).toBeInTheDocument();
    });
});
