"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";

const NAV_LINKS = [
  { label: "Luyện Shadowing", href: "/studio/11111111-1111-1111-1111-111111111101" },
  { label: "Kho bài học", href: "/#library" },
  { label: "Bản thu của tôi", href: "/dashboard" },
  { label: "Cách hoạt động", href: "/#how-it-works" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Điều hướng chính">
          {NAV_LINKS.map((item) => {
            const isActive = pathname !== "/" && pathname.startsWith(item.href.split("#")[0]) && item.href !== "/";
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
          <Link href="/dashboard">
            <Button variant="ghost" size="md">
              Dashboard
            </Button>
          </Link>
          <Link href="/studio/11111111-1111-1111-1111-111111111101">
            <Button variant="primary" size="md">
              Bắt đầu miễn phí
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
