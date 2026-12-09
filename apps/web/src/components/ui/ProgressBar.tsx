interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "indigo" | "orange" | "emerald";
  height?: "sm" | "md";
  className?: string;
}

const BAR_COLORS = {
  indigo: "bg-[var(--color-brand-primary)]",
  orange: "bg-[var(--color-accent-orange)]",
  emerald: "bg-[var(--color-status-success)]",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "indigo",
  height = "md",
  className = "",
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const hClass = height === "sm" ? "h-1.5" : "h-2";

  return (
    <div
      className={`w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-bg-subtle)] ${hClass} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`${hClass} rounded-[var(--radius-full)] transition-all duration-300 ${BAR_COLORS[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
