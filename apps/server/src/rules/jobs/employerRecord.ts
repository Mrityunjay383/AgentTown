import type { WorldState } from "../../types/world.js";

export type EmployerRecord = {
    paid: number;
    refused: number;
    unaffordable: number;
};

export function employerRecord(world: WorldState, ownerId: string): EmployerRecord {
    const record: EmployerRecord = { paid: 0, refused: 0, unaffordable: 0 };

    for (const job of world.jobs) {
        if (job.ownerId !== ownerId || job.status !== "COMPLETED") {
            continue;
        }

        if (job.outcome === "PAID") record.paid += 1;
        if (job.outcome === "REFUSED") record.refused += 1;
        if (job.outcome === "UNAFFORDABLE") record.unaffordable += 1;
    }

    return record;
}
