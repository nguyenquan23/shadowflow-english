import Link from "next/link";
import { ROUTES } from "@/core/constants/routes";
import { BrandLogo } from "@/design-system/primitives/BrandLogo";

const LINK_GROUPS = [
  {
    title: "Sản phẩm",
    links: [
      { label: "Phòng Shadowing YouTube", href: ROUTES.DEFAULT_STUDIO },
      { label: "Kho bài học US/UK", href: ROUTES.LIBRARY },
      { label: "Quản lý bản thu âm", href: ROUTES.DASHBOARD },
      { label: "Góc Giáo Viên", href: ROUTES.TEACHER },
    ],
  },
  {
    title: "Tài nguyên",
    links: [
      { label: "Hướng dẫn Shadowing", href: ROUTES.HOW_IT_WORKS },
      { label: "Coffee Shop Small Talk", href: ROUTES.DEFAULT_STUDIO },
      { label: "Daily Tech Standup", href: ROUTES.studio("11111111-1111-1111-1111-111111111102") },
      { label: "TED Talk: Tiny Habits", href: ROUTES.studio("11111111-1111-1111-1111-111111111103") },
    ],
  },
  {
    title: "Kiến trúc",
    links: [
      { label: "Go gRPC Microservices", href: ROUTES.DASHBOARD },
      { label: "PostgreSQL & Supabase", href: ROUTES.DASHBOARD },
      { label: "Next.js Design System", href: ROUTES.HOME },
      { label: "YouTube IFrame API", href: ROUTES.DEFAULT_STUDIO },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-canvas)]">
      <div className="mx-auto max-w-[1240px] px-6 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <BrandLogo />
            <p className="max-w-[340px] text-[13px] leading-5 text-[var(--color-text-secondary)]">
              Nền tảng luyện nói tiếng Anh theo phương pháp Shadowing từ video YouTube kết hợp thu âm và phân tích sóng âm thông minh.
            </p>
          </div>
          {LINK_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">{group.title}</h3>
              <ul className="space-y-2">
                {group.links.map((lk) => (
                  <li key={lk.label}>
                    <Link
                      href={lk.href}
                      className="text-[13px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-primary)]"
                    >
                      {lk.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[var(--color-border-default)] pt-5 text-[12px] text-[var(--color-text-muted)] sm:flex-row">
          <span>© 2026 ShadowFlow. Nền tảng luyện Shadowing tiếng Anh.</span>
          <span>Tiếng Việt · English</span>
        </div>
      </div>
    </footer>
  );
}
