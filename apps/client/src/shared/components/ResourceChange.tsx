import { changeColor, formatSigned } from "../format";

type ResourceChangeProps = {
    label: string;
    before: number;
    after: number;
};

export function ResourceChange({ label, before, after }: ResourceChangeProps) {
    const difference = after - before;

    return (
        <div className="rounded-md border border-slate-800 px-3 py-2">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-0.5 flex items-baseline justify-between gap-2 text-sm tabular-nums">
                <span className="text-slate-300">
                    {before}
                    <span className="mx-1 text-slate-600">→</span>
                    {after}
                </span>
                <span className={`text-xs ${changeColor(difference, "text-slate-600")}`}>
                    {difference === 0 ? "no change" : formatSigned(difference)}
                </span>
            </p>
        </div>
    );
}
