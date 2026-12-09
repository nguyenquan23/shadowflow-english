import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShadowFlow — Luyện Shadowing & Thu Âm Tiếng Anh Từ YouTube",
  description:
    "Nhúng video YouTube, luyện nhại theo phụ đề đồng bộ EN/VI, thu âm giọng nói trực tiếp và so sánh sóng âm A/B mỗi ngày.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
