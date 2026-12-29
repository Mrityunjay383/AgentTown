import { changeColor, formatSigned } from "../format";

type ResourceChangeProps = {
    label: string;
    before: number;
    after: number;
    boxed?: boolean;
};

export function ResourceChange({ label, before, after, boxed = false }: ResourceChangeProps) {
    const difference = after - before;
    const containerClass = boxed
        ? "rounded-lg border border-slate-800 bg-slate-900 p-3"
        : "min-w-0";

    return (
        <div className={containerClass}>
            <p className="text-xs text-slate-500">{label}</p>

            <p className="mt-1 text-sm font-medium tabular-nums text-slate-300">
                {before}
                <span className="mx-1 text-slate-600">→</span>
                {after}
            </p>

            <p className={`mt-1 text-xs font-medium ${changeColor(difference)}`}>
                {formatSigned(difference)}
            </p>
        </div>
    );
}
