import Link from "next/link";

interface BrandLogoProps {
  href?: string;
}

export function BrandLogo({ href = "/" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 no-underline transition-opacity hover:opacity-90"
    >
      <span
        className="flex h-[38px] w-[38px] items-center justify-center rounded-[var(--radius-md)]"
        style={{ backgroundColor: "var(--color-brand-primary)" }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="10" width="2.8" height="4" rx="1.4" fill="#FFFFFF" />
          <rect x="7.8" y="6" width="2.8" height="12" rx="1.4" fill="#FFFFFF" />
          <rect x="12.6" y="3" width="2.8" height="18" rx="1.4" fill="#FBBF24" />
          <rect x="17.4" y="7.5" width="2.8" height="9" rx="1.4" fill="#FFFFFF" />
        </svg>
      </span>
      <span
        className="text-[20px] font-semibold tracking-[-0.02em]"
        style={{ color: "var(--color-text-primary)" }}
      >
        ShadowFlow
      </span>
    </Link>
  );
}
