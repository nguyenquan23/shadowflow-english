"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Button } from "@/components/ui/Button";
import { ClockIcon, FlameIcon, MicIcon, SearchIcon, TargetIcon } from "@/components/ui/Icons";
import { KpiStatCard } from "@/components/features/KpiStatCard";
import { YouTubeImportBar } from "@/components/features/YouTubeImportBar";
import { LessonCard } from "@/components/features/LessonCard";
import { RecordingsTable } from "@/components/features/RecordingsTable";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { SEED_LESSONS, SEED_RECORDINGS, SEED_STATS } from "@/lib/seedData";
import type { Lesson, Recording, UserStats } from "@/types/shadowing";

const DASH_FILTERS = ["Tất cả", "Giao tiếp hàng ngày", "Công sở & Phỏng vấn", "IELTS Speaking"];

export default function DashboardPage() {
  const [lessons, setLessons] = useState<Lesson[]>(SEED_LESSONS);
  const [recordings, setRecordings] = useState<Recording[]>(SEED_RECORDINGS);
  const [stats, setStats] = useState<UserStats>(SEED_STATS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      shadowflowApi.listLessons({ category: category === "Tất cả" ? undefined : category, search: search || undefined }),
      shadowflowApi.listRecordings(undefined, 20),
      shadowflowApi.getUserStats(),
    ]).then(([lRes, rRes, sRes]) => {
      if (cancelled) return;
      setLessons(lRes.lessons);
      setRecordings(rRes.recordings);
      setStats(sRes.stats);
    });
    return () => {
      cancelled = true;
    };
  }, [category, search]);

  const weeklyPct = Math.round((stats.weeklyMinutes / Math.max(1, stats.weeklyGoalMinutes)) * 100);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-canvas)] lg:flex-row">
      <AppSidebar stats={stats} />

      <main className="flex-1 space-y-7 px-6 py-8 lg:px-9">
        {/* Top Greeting Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              Chào buổi sáng, Quân
            </h1>
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Tiếp tục luyện Shadowing hôm nay để duy trì chuỗi {stats.streakDays} ngày liên tiếp nhé.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-[42px] w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3.5 sm:w-[260px]">
              <SearchIcon size={16} className="text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bài học, bản thu..."
                aria-label="Tìm kiếm bài học"
                className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
              />
            </div>
            <Link href={`/studio/${lessons[0]?.id || SEED_LESSONS[0].id}`}>
              <Button variant="primary" size="md">
                Luyện Shadowing ngay
              </Button>
            </Link>
          </div>
        </div>

        {/* 4 KPI Stat Cards */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <KpiStatCard
            label="Chuỗi luyện tập"
            value={`${stats.streakDays} ngày`}
            delta="+3 ngày so với tuần trước"
            deltaTone="success"
            iconBg="var(--color-bg-accent-soft)"
            iconColor="var(--color-accent-orange)"
            icon={<FlameIcon size={18} />}
          />
          <KpiStatCard
            label="Bản thu đã lưu"
            value={`${stats.totalRecordings} bản thu`}
            delta={`${stats.todayRecordings} bản mới hôm nay`}
            deltaTone="brand"
            iconBg="var(--color-bg-brand-soft)"
            iconColor="var(--color-brand-primary)"
            icon={<MicIcon size={18} />}
          />
          <KpiStatCard
            label="Điểm khớp trung bình"
            value={`${stats.avgMatchScore}%`}
            delta="+6% trong tháng này"
            deltaTone="success"
            iconBg="var(--color-bg-success-soft)"
            iconColor="var(--color-status-success)"
            icon={<TargetIcon size={18} />}
          />
          <KpiStatCard
            label="Thời gian tuần này"
            value={`${stats.weeklyMinutes} / ${stats.weeklyGoalMinutes} phút`}
            delta={`Đạt ${weeklyPct}% mục tiêu tuần`}
            deltaTone="muted"
            iconBg="var(--color-bg-amber-soft)"
            iconColor="var(--color-accent-amber-dark)"
            icon={<ClockIcon size={18} />}
          />
        </div>

        {/* YouTube URL Import Banner */}
        <YouTubeImportBar variant="banner" />

        {/* Continue Shadowing Lessons */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
              Tiếp tục luyện Shadowing
            </h2>
            <div className="flex flex-wrap gap-2">
              {DASH_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                    category === cat
                      ? "border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] text-[var(--color-brand-primary)]"
                      : "bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {lessons.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </section>

        {/* Recent Saved Recordings Table */}
        <RecordingsTable recordings={recordings} />
      </main>
    </div>
  );
}
