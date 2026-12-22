import type { SystemState } from "../../../types/world";

type SystemCardProps = {
    system: SystemState;
};

export function SystemCard({ system }: SystemCardProps) {
    const stats = [
        { label: "Cash", value: system.cash, color: "text-emerald-400" },
        { label: "Food", value: system.food, color: "text-amber-400" },
        { label: "Land", value: system.land, color: "text-lime-400" },
        { label: "Buys food at", value: system.buysFoodAt, color: "text-cyan-400" },
        { label: "Sells food at", value: system.sellsFoodAt, color: "text-cyan-400" },
        { label: "Sells land at", value: system.sellsLandAt, color: "text-cyan-400" },
    ];

    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-white">Town reserves</h3>
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    System
                </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                    >
                        <p className="text-xs text-slate-400">{stat.label}</p>
                        <p className={`mt-2 text-xl font-semibold tabular-nums ${stat.color}`}>
                            {stat.value.toLocaleString()}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}
