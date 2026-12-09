import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

const LINK_GROUPS = [
  {
    title: "Sản phẩm",
    links: [
      { label: "Phòng Shadowing YouTube", href: "/studio/11111111-1111-1111-1111-111111111101" },
      { label: "Kho bài học US/UK", href: "/#library" },
      { label: "Quản lý bản thu âm", href: "/dashboard" },
      { label: "Cách hoạt động", href: "/#how-it-works" },
    ],
  },
  {
    title: "Tài nguyên",
    links: [
      { label: "Hướng dẫn Shadowing", href: "/#how-it-works" },
      { label: "Mẹo nối âm & ngữ điệu", href: "/studio/11111111-1111-1111-1111-111111111101" },
      { label: "IELTS Speaking Tips", href: "/studio/11111111-1111-1111-1111-111111111103" },
      { label: "Daily Tech Standup", href: "/studio/11111111-1111-1111-1111-111111111102" },
    ],
  },
  {
    title: "Kiến trúc",
    links: [
      { label: "Go gRPC Microservices", href: "/dashboard" },
      { label: "PostgreSQL 16 Storage", href: "/dashboard" },
      { label: "Next.js Design System", href: "/" },
      { label: "YouTube IFrame API", href: "/studio/11111111-1111-1111-1111-111111111101" },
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
