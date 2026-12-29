import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Bell } from "lucide-react";
import type { Agent, Job } from "../../../types/world";
import { IconButton } from "../../../shared/components/IconButton";
import { openJobs, unseenJobIds } from "../unseenJobs";
import { JobsPanel } from "./JobsPanel";

type JobsBellProps = {
    jobs: Job[];
    agents: Agent[];
};

export function JobsBell({ jobs, agents }: JobsBellProps) {
    const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(new Set());
    const [newWhileOpen, setNewWhileOpen] = useState<ReadonlySet<string>>(new Set());
    const unseen = unseenJobIds(jobs, seenIds);

    function handleOpenChange(open: boolean) {
        if (open) {
            setNewWhileOpen(new Set(unseen));
            setSeenIds(new Set([...seenIds, ...openJobs(jobs).map((job) => job.id)]));
        }
    }

    return (
        <Popover.Root onOpenChange={handleOpenChange}>
            <Popover.Trigger asChild>
                <IconButton label={unseen.length > 0 ? `Jobs, ${unseen.length} new` : "Jobs"}>
                    <Bell className="h-4 w-4" />
                    {unseen.length > 0 && (
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full border border-slate-900 bg-red-500" />
                    )}
                </IconButton>
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Content
                    align="end"
                    sideOffset={8}
                    className="z-50 overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-2xl shadow-black/40"
                >
                    <JobsPanel jobs={jobs} agents={agents} newJobIds={newWhileOpen} />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
