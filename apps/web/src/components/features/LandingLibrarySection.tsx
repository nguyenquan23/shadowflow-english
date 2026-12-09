"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { LessonCard } from "@/components/features/LessonCard";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { SEED_LESSONS } from "@/lib/seedData";
import type { Lesson } from "@/types/shadowing";

const FILTERS = [
  { label: "Tất cả bài học", category: "", accent: "" },
  { label: "Giao tiếp hàng ngày", category: "Giao tiếp hàng ngày", accent: "" },
  { label: "Công sở & Phỏng vấn", category: "Công sở & Phỏng vấn", accent: "" },
  { label: "IELTS Speaking", category: "IELTS Speaking", accent: "" },
  { label: "Giọng Mỹ (US)", category: "", accent: "US Accent" },
  { label: "Giọng Anh (UK)", category: "", accent: "UK Accent" },
];

export function LandingLibrarySection() {
  const [activeFilter, setActiveFilter] = useState(0);
  const [lessons, setLessons] = useState<Lesson[]>(SEED_LESSONS);

  useEffect(() => {
    const f = FILTERS[activeFilter];
    let cancelled = false;
    shadowflowApi
      .listLessons({ category: f.category || undefined, accent: f.accent || undefined })
      .then(({ lessons: list }) => {
        if (!cancelled && list.length > 0) setLessons(list);
        else if (!cancelled) setLessons([]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeFilter]);

  return (
    <section id="library" className="bg-[var(--color-bg-canvas)] py-20">
      <div className="mx-auto max-w-[1240px] space-y-8 px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <h2 className="text-[34px] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              Kho bài luyện Shadowing nổi bật
            </h2>
            <p className="text-[15px] text-[var(--color-text-secondary)]">
              Chọn video YouTube yêu thích và bắt đầu ghi âm bản shadowing đầu tiên của bạn.
            </p>
          </div>
          <Link href="/dashboard">
            <Button variant="secondary" size="md">
              Xem tất cả bài học
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {FILTERS.map((f, idx) => (
            <button
              key={f.label}
              type="button"
              onClick={() => setActiveFilter(idx)}
              className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-semibold transition-all ${
                activeFilter === idx
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-brand)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {lessons.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {lessons.slice(0, 6).map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        ) : (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-10 text-center text-[14px] text-[var(--color-text-muted)]">
            Chưa có bài học nào trong danh mục này. Bạn có thể dán link YouTube ở trên để tạo bài luyện mới!
          </div>
        )}
      </div>
    </section>
  );
}
