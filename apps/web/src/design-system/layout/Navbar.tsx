"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/core/constants/routes";
import { BrandLogo } from "@/design-system/primitives/BrandLogo";
import { Button } from "@/design-system/primitives/Button";

const NAV_LINKS = [
  { label: "Luyện Shadowing", href: ROUTES.DEFAULT_STUDIO },
  { label: "Kho bài học", href: ROUTES.LIBRARY },
  { label: "Bản thu của tôi", href: ROUTES.DASHBOARD },
  { label: "Góc Giáo Viên", href: ROUTES.TEACHER },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Điều hướng chính">
          {NAV_LINKS.map((item) => {
            const baseHref = item.href.split("#")[0];
            const isActive = pathname !== "/" && baseHref !== "/" && pathname.startsWith(baseHref);
            return (
              <Link
                key={item.label}
                href={item.href}
                className="text-[15px] font-medium transition-colors hover:text-[var(--color-brand-primary)]"
                style={{
                  color: isActive ? "var(--color-brand-primary)" : "var(--color-text-secondary)",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link href={ROUTES.DASHBOARD}>
            <Button variant="ghost" size="md">
              Dashboard
            </Button>
          </Link>
          <Link href={ROUTES.DEFAULT_STUDIO}>
            <Button variant="primary" size="md">
              Bắt đầu miễn phí
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
