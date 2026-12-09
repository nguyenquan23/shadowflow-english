import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "record" | "white";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-brand-primary)] text-[var(--color-text-on-dark)] hover:bg-[var(--color-brand-hover)] border border-transparent",
  secondary:
    "bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:bg-[var(--color-bg-canvas)]",
  ghost:
    "bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] border border-transparent",
  record:
    "bg-[var(--color-status-record)] text-[var(--color-text-on-dark)] hover:brightness-95 border border-transparent shadow-[var(--shadow-record-glow)]",
  white:
    "bg-[var(--color-bg-surface)] text-[var(--color-brand-primary)] hover:bg-[var(--color-bg-brand-soft)] border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-[13px] rounded-[var(--radius-sm)]",
  md: "px-[18px] py-2.5 text-[14px] rounded-[var(--radius-md)]",
  lg: "px-6 py-3.5 text-[15px] rounded-[var(--radius-md)]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 font-semibold leading-5 transition-all disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon}
      <span>{loading ? "Đang xử lý..." : children}</span>
    </button>
  );
}
