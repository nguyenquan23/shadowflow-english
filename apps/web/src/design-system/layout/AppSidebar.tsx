"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/core/constants/routes";
import { BrandLogo } from "@/design-system/primitives/BrandLogo";
import { BookIcon, FlameIcon, FolderIcon, HomeIcon, MicIcon } from "@/design-system/primitives/Icons";
import { ProgressBar } from "@/design-system/primitives/ProgressBar";
import type { UserStats } from "@/types/shadowing";

interface AppSidebarProps {
  stats: UserStats;
}

export function AppSidebar({ stats }: AppSidebarProps) {
  const pathname = usePathname();
  const navItems = [
    { label: "Tổng quan", href: ROUTES.DASHBOARD, icon: HomeIcon, active: pathname === ROUTES.DASHBOARD },
    { label: "Phòng Shadowing", href: ROUTES.DEFAULT_STUDIO, icon: MicIcon, active: pathname.startsWith("/studio") },
    { label: "Góc Giáo Viên", href: ROUTES.TEACHER, icon: BookIcon, active: pathname.startsWith(ROUTES.TEACHER) },
    { label: `Bản thu của tôi (${stats.totalRecordings})`, href: ROUTES.DASHBOARD_RECORDINGS, icon: FolderIcon, active: false },
    { label: "Trang chủ", href: ROUTES.HOME, icon: FlameIcon, active: pathname === ROUTES.HOME },
  ];

  const remaining = Math.max(0, stats.dailyGoalMinutes - stats.todayMinutes);

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 lg:min-h-screen lg:w-[260px] lg:border-r lg:border-b-0">
      <div className="space-y-7">
        <BrandLogo />
        <nav className="space-y-1.5" aria-label="Menu ứng dụng">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-[14px] transition-colors ${
                  item.active
                    ? "bg-[var(--color-bg-brand-soft)] font-semibold text-[var(--color-brand-primary)]"
                    : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-canvas)]"
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2.5 rounded-[var(--radius-lg)] bg-[var(--color-bg-accent-soft)] p-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-accent-orange)]">
          <FlameIcon size={18} />
          <span>Chuỗi {stats.streakDays} ngày!</span>
        </div>
        <p className="text-[12px] leading-4 text-[var(--color-text-secondary)]">
          {remaining > 0
            ? `Còn ${remaining} phút nữa là hoàn thành mục tiêu ${stats.dailyGoalMinutes} phút hôm nay.`
            : "Tuyệt vời! Bạn đã đạt mục tiêu Shadowing hôm nay."}
        </p>
        <ProgressBar value={stats.todayMinutes} max={stats.dailyGoalMinutes} tone="orange" height="sm" />
      </div>
    </aside>
  );
}
