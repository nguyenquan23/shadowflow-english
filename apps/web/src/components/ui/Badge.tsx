import React from "react";

export type BadgeTone = "indigo" | "amber" | "emerald" | "record" | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  indigo:
    "bg-[var(--color-bg-brand-soft)] text-[var(--color-brand-primary)] border border-[var(--color-border-brand)]",
  amber:
    "bg-[var(--color-bg-accent-soft)] text-[var(--color-accent-orange)] border border-transparent",
  emerald:
    "bg-[var(--color-bg-success-soft)] text-[var(--color-status-success)] border border-transparent",
  record:
    "bg-[var(--color-bg-record-soft)] text-[var(--color-status-record)] border border-transparent",
  neutral:
    "bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] border border-transparent",
};

export function Badge({ tone = "indigo", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-full)] px-2.5 py-1 text-[12px] font-semibold leading-4 whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
