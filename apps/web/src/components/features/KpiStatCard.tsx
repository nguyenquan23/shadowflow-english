import React from "react";
import { Card } from "@/components/ui/Card";

interface KpiStatCardProps {
  label: string;
  value: string;
  delta: string;
  deltaTone?: "success" | "brand" | "muted";
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
}

const DELTA_COLORS = {
  success: "text-[var(--color-status-success)]",
  brand: "text-[var(--color-brand-primary)]",
  muted: "text-[var(--color-text-muted)]",
};

export function KpiStatCard({
  label,
  value,
  delta,
  deltaTone = "success",
  iconBg,
  iconColor,
  icon,
}: KpiStatCardProps) {
  return (
    <Card elevation="sm" className="space-y-2.5 p-4.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-[var(--color-text-secondary)]">{label}</span>
        <span
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[var(--radius-sm)]"
          style={{ backgroundColor: iconBg, color: iconColor }}
        >
          {icon}
        </span>
      </div>
      <p className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[var(--color-text-primary)]">
        {value}
      </p>
      <p className={`text-[12px] font-medium ${DELTA_COLORS[deltaTone]}`}>{delta}</p>
    </Card>
  );
}
