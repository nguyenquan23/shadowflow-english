import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: "none" | "sm" | "lg";
  borderTone?: "default" | "brand";
  surface?: "white" | "canvas" | "brandSoft";
}

const ELEVATION_CLASSES = {
  none: "",
  sm: "shadow-[var(--shadow-card-sm)]",
  lg: "shadow-[var(--shadow-studio-lg)]",
};

const BORDER_CLASSES = {
  default: "border border-[var(--color-border-default)]",
  brand: "border-[1.5px] border-[var(--color-border-brand)]",
};

const SURFACE_CLASSES = {
  white: "bg-[var(--color-bg-surface)]",
  canvas: "bg-[var(--color-bg-canvas)]",
  brandSoft: "bg-[var(--color-bg-brand-soft)]",
};

export function Card({
  elevation = "sm",
  borderTone = "default",
  surface = "white",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-[var(--radius-lg)] ${SURFACE_CLASSES[surface]} ${BORDER_CLASSES[borderTone]} ${ELEVATION_CLASSES[elevation]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
