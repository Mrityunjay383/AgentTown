import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { DecisionRecord } from "../../../types/decision";
import { IconButton } from "../../../shared/components/IconButton";
import { DecisionInspector } from "./DecisionInspector";

type InspectorSheetProps = {
    decision: DecisionRecord | null;
    history: DecisionRecord[];
    onClose: () => void;
};

export function InspectorSheet({ decision, history, onClose }: InspectorSheetProps) {
    return (
        <Dialog.Root open={decision !== null} onOpenChange={(open) => !open && onClose()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
                <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-xl border-t border-slate-800 bg-slate-900">
                    <Dialog.Title className="sr-only">Decision details</Dialog.Title>
                    <Dialog.Description className="sr-only">
                        Rationale, outcome, resource changes and policy checks.
                    </Dialog.Description>
                    <div className="sticky top-0 flex justify-end bg-slate-900 p-2">
                        <Dialog.Close asChild>
                            <IconButton label="Close decision details">
                                <X className="h-4 w-4" />
                            </IconButton>
                        </Dialog.Close>
                    </div>
                    <DecisionInspector decision={decision} history={history} />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
