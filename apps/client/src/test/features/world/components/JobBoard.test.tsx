import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JobBoard } from "../../../../features/world/components/JobBoard.tsx";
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

function job(id: string, status: Job["status"]): Job {
    return { id, ownerId: "agent-cora", units: 2, payment: 25, postedTick: 1, status, workerId: null, productionId: null };
}

describe("JobBoard", () => {
    it("lists only open jobs with the owner's name", () => {
        render(<JobBoard agents={[cora]} jobs={[job("job-1", "OPEN"), job("job-2", "CANCELLED")]} />);

        expect(screen.getByText("1 open")).toBeInTheDocument();
        expect(screen.getAllByText("Cora · farm 2 land")).toHaveLength(1);
        expect(screen.getByText("25 cash")).toBeInTheDocument();
    });

    it("says when there are no open jobs", () => {
        render(<JobBoard agents={[cora]} jobs={[]} />);

        expect(screen.getByText("No open farm jobs.")).toBeInTheDocument();
    });
});
