import type { Job } from "../../types/world";

export function openJobs(jobs: Job[]): Job[] {
    return jobs.filter((job) => job.status === "OPEN");
}

export function unseenJobIds(jobs: Job[], seenIds: ReadonlySet<string>): string[] {
    return openJobs(jobs)
        .map((job) => job.id)
        .filter((id) => !seenIds.has(id));
}
