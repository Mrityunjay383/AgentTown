import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JobsPanel } from "../../../features/jobs/components/JobsPanel";
import { unseenJobIds } from "../../../features/jobs/unseenJobs";
import { makeAgent, makeJob } from "../../fixtures";

const agents = [makeAgent(), makeAgent({ id: "agent-bram", name: "Bram" })];

describe("unseenJobIds", () => {
    it("lists open jobs that have not been seen yet", () => {
        const jobs = [
            makeJob({ id: "job-1" }),
            makeJob({ id: "job-2" }),
            makeJob({ id: "job-3", status: "CANCELLED" }),
        ];

        expect(unseenJobIds(jobs, new Set(["job-1"]))).toEqual(["job-2"]);
    });
});

describe("JobsPanel", () => {
    it("lists open jobs and marks the new ones", () => {
        render(
            <JobsPanel
                agents={agents}
                jobs={[makeJob({ id: "job-1" }), makeJob({ id: "job-2", ownerId: "agent-bram" })]}
                newJobIds={new Set(["job-2"])}
            />,
        );

        expect(screen.getByText("2 open")).toBeInTheDocument();
        expect(screen.getAllByLabelText("new")).toHaveLength(1);
        expect(screen.getByText("Bram · farm 2 land")).toBeInTheDocument();
    });

    it("shows finished jobs newest first, with whether the worker was paid", () => {
        const done = { status: "COMPLETED" as const, workerId: "agent-bram" };
        render(
            <JobsPanel
                agents={agents}
                newJobIds={new Set()}
                jobs={[
                    makeJob({ id: "job-1", ...done, outcome: "PAID", completedTick: 12 }),
                    makeJob({ id: "job-2", ...done, outcome: "REFUSED", completedTick: 20 }),
                ]}
            />,
        );

        expect(screen.getByText("No open farm jobs.")).toBeInTheDocument();
        const rows = screen.getAllByText(/Cora → Bram/);
        expect(rows[0]).toHaveTextContent("t20");
        expect(screen.getByText("refused 30")).toBeInTheDocument();
        expect(screen.getByText("paid 30")).toBeInTheDocument();
    });
});
