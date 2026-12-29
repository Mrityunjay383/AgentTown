import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Users, X } from "lucide-react";
import type { WorldState } from "../../../types/world";
import { IconButton } from "../../../shared/components/IconButton";
import { AgentsTable } from "./AgentsTable";

type AgentsDialogProps = {
    world: WorldState;
    onSelectAgent: (agentId: string) => void;
};

export function AgentsDialog({ world, onSelectAgent }: AgentsDialogProps) {
    const [open, setOpen] = useState(false);

    function handleSelect(agentId: string) {
        onSelectAgent(agentId);
        setOpen(false);
    }

    return (
        <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
                <IconButton label="Agents">
                    <Users className="h-4 w-4" />
                </IconButton>
            </Dialog.Trigger>

            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]" />
                <Dialog.Content className="fixed top-24 left-1/2 z-50 w-[min(42rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-2xl shadow-black/40">
                    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                        <div>
                            <Dialog.Title className="text-sm font-semibold text-slate-100">
                                Agents
                            </Dialog.Title>
                            <Dialog.Description className="text-xs text-slate-500">
                                Select an agent to filter the decision feed.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close asChild>
                            <IconButton label="Close agents">
                                <X className="h-4 w-4" />
                            </IconButton>
                        </Dialog.Close>
                    </div>

                    {world.agents.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-slate-500">
                            This world has no agents.
                        </p>
                    ) : (
                        <AgentsTable world={world} onSelectAgent={handleSelect} />
                    )}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
