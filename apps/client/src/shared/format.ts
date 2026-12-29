export function humanize(code: string): string {
    return code.replaceAll("_", " ");
}

export function formatSigned(value: number): string {
    return value > 0 ? `+${value}` : `${value}`;
}

export function changeColor(difference: number, neutral = "text-slate-400"): string {
    if (difference > 0) return "text-emerald-400";
    if (difference < 0) return "text-red-400";
    return neutral;
}
