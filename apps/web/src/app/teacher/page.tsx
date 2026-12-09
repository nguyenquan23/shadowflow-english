"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ClockIcon, FlameIcon, MicIcon, SearchIcon, TargetIcon } from "@/components/ui/Icons";
import { KpiStatCard } from "@/components/features/KpiStatCard";
import {
  TeacherAudioInspector,
  type TeacherAudioInspectorHandle,
} from "@/components/features/TeacherAudioInspector";
import { TeacherFeedbackForm } from "@/components/features/TeacherFeedbackForm";
import { TeacherFeedbackList } from "@/components/features/TeacherFeedbackList";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { formatMs, formatRelativeTime } from "@/lib/format";
import { SEED_RECORDINGS, SEED_STATS } from "@/lib/seedData";
import type { FeedbackStatus, Recording, ReviewStatus, TeacherFeedback, TimestampNote, UserStats } from "@/types/shadowing";

type FilterTab = "all" | "pending" | "reviewed" | "needs_practice";

const REVIEW_BADGE: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Chờ cô chấm", tone: "neutral" },
  needs_practice: { label: "Cần luyện thêm", tone: "amber" },
  good: { label: "Đạt yêu cầu", tone: "indigo" },
  excellent: { label: "Xuất sắc", tone: "emerald" },
};

export default function TeacherPortalPage() {
  const [recordings, setRecordings] = useState<Recording[]>(SEED_RECORDINGS);
  const [stats, setStats] = useState<UserStats>(SEED_STATS);
  const [selectedId, setSelectedId] = useState<string>(SEED_RECORDINGS[0]?.id ?? "");
  const [feedbacks, setFeedbacks] = useState<TeacherFeedback[]>([]);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [currentAudioSec, setCurrentAudioSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const inspectorRef = useRef<TeacherAudioInspectorHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      shadowflowApi.listRecordings(undefined, 50),
      shadowflowApi.getUserStats(),
    ]).then(([rRes, sRes]) => {
      if (cancelled) return;
      setRecordings(rRes.recordings);
      setStats(sRes.stats);
      if (rRes.recordings.length > 0) {
        setSelectedId((prev) => (rRes.recordings.some((r) => r.id === prev) ? prev : rRes.recordings[0].id));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    shadowflowApi.listTeacherFeedbacks(selectedId).then(({ feedbacks: list }) => {
      if (!cancelled) setFeedbacks(list);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const filteredRecordings = useMemo(() => {
    return recordings.filter((r) => {
      const st = r.reviewStatus ?? "pending";
      if (filter === "pending" && st !== "pending") return false;
      if (filter === "reviewed" && st === "pending") return false;
      if (filter === "needs_practice" && st !== "needs_practice") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return r.lessonTitle.toLowerCase().includes(q) || `take #${r.takeNumber}`.includes(q);
      }
      return true;
    });
  }, [recordings, filter, search]);

  const selectedRecording = useMemo(
    () => recordings.find((r) => r.id === selectedId) ?? filteredRecordings[0] ?? null,
    [recordings, selectedId, filteredRecordings]
  );

  const pendingCount = useMemo(
    () => recordings.filter((r) => (r.reviewStatus ?? "pending") === "pending").length,
    [recordings]
  );
  const reviewedCount = recordings.length - pendingCount;

  const handleTimeUpdate = useCallback((sec: number) => {
    setCurrentAudioSec(sec);
  }, []);

  const handleSubmitFeedback = async (payload: {
    teacherName: string;
    rating: number;
    pronunciationScore: number;
    comment: string;
    timestampNotes: TimestampNote[];
    status: FeedbackStatus;
  }) => {
    if (!selectedRecording) return;
    setSubmitting(true);
    try {
      const { feedback } = await shadowflowApi.addTeacherFeedback(selectedRecording.id, payload);
      setFeedbacks((prev) => [feedback, ...prev]);
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === selectedRecording.id
            ? {
                ...r,
                feedbackCount: (r.feedbackCount ?? 0) + 1,
                reviewStatus: payload.status,
              }
            : r
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!selectedRecording) return;
    await shadowflowApi.deleteTeacherFeedback(feedbackId);
    setFeedbacks((prev) => {
      const next = prev.filter((f) => f.id !== feedbackId);
      setRecordings((recs) =>
        recs.map((r) =>
          r.id === selectedRecording.id
            ? {
                ...r,
                feedbackCount: next.length,
                reviewStatus: next[0]?.status ?? "pending",
              }
            : r
        )
      );
      return next;
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-canvas)] lg:flex-row">
      <AppSidebar stats={stats} />

      <main className="flex-1 space-y-6 px-6 py-8 lg:px-9">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Góc Giáo Viên · Chấm &amp; Nhận Xét Bài Thu
              </h1>
              <Badge tone="indigo">Teacher Portal</Badge>
            </div>
            <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
              Nghe lại bản thu Shadowing của học viên, gắn góp ý phát âm theo từng mốc giây và chấm điểm chi tiết.
            </p>
          </div>

          <div className="flex h-[42px] w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3.5 sm:w-[270px]">
            <SearchIcon size={16} className="text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên bài học, Take #..."
              aria-label="Tìm bài ghi âm"
              className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
          </div>
        </div>

        {/* 4 Teacher KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiStatCard
            label="Tổng bản thu học viên"
            value={`${recordings.length} bài`}
            delta="Đồng bộ từ PostgreSQL & Supabase"
            deltaTone="brand"
            iconBg="var(--color-bg-brand-soft)"
            iconColor="var(--color-brand-primary)"
            icon={<MicIcon size={18} />}
          />
          <KpiStatCard
            label="Đang chờ cô nhận xét"
            value={`${pendingCount} bài`}
            delta={pendingCount > 0 ? "Ưu tiên chấm trước" : "Đã chấm hết bài mới"}
            deltaTone={pendingCount > 0 ? "muted" : "success"}
            iconBg="var(--color-bg-amber-soft)"
            iconColor="var(--color-accent-amber-dark)"
            icon={<ClockIcon size={18} />}
          />
          <KpiStatCard
            label="Đã gửi nhận xét"
            value={`${reviewedCount} bài`}
            delta="Học viên xem ngay trong Studio"
            deltaTone="success"
            iconBg="var(--color-bg-success-soft)"
            iconColor="var(--color-status-success)"
            icon={<TargetIcon size={18} />}
          />
          <KpiStatCard
            label="Điểm khớp TB lớp"
            value={`${stats.avgMatchScore}%`}
            delta="Ổn định tuần này"
            deltaTone="success"
            iconBg="var(--color-bg-accent-soft)"
            iconColor="var(--color-accent-orange)"
            icon={<FlameIcon size={18} />}
          />
        </div>

        {/* 2-Column Teacher Review Workspace */}
        <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
          {/* Left Queue: Student Recordings */}
          <Card elevation="sm" className="flex flex-col gap-3.5 p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", `Tất cả (${recordings.length})`],
                  ["pending", `Chờ chấm (${pendingCount})`],
                  ["reviewed", `Đã chấm (${reviewedCount})`],
                  ["needs_practice", "Cần luyện"],
                ] as [FilterTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                    filter === tab
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {filteredRecordings.map((rec) => {
                const isSelected = selectedRecording?.id === rec.id;
                const badge = REVIEW_BADGE[rec.reviewStatus ?? "pending"];
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedId(rec.id)}
                    className={`w-full cursor-pointer rounded-[var(--radius-md)] border p-3.5 text-left transition-all ${
                      isSelected
                        ? "border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-soft)]"
                        : "border-[var(--color-border-default)] bg-[var(--color-bg-surface)] hover:border-[var(--color-border-brand)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {rec.lessonTitle}
                      </p>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">
                      Take #{rec.takeNumber} · Câu {rec.lineIndex + 1}/{rec.totalLines} · {formatMs(rec.durationMs)}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                      <span>{formatRelativeTime(rec.createdAt)}</span>
                      <span className="font-semibold text-[var(--color-brand-primary)]">
                        Máy chấm {rec.overallScore}% · {rec.feedbackCount ?? 0} nhận xét
                      </span>
                    </div>
                  </button>
                );
              })}

              {filteredRecordings.length === 0 && (
                <p className="rounded-[var(--radius-md)] bg-[var(--color-bg-canvas)] p-5 text-center text-[13px] text-[var(--color-text-muted)]">
                  Không có bản thu nào khớp bộ lọc hiện tại.
                </p>
              )}
            </div>
          </Card>

          {/* Right Workspace: Audio Inspector + Feedback Form + Feedback History */}
          {selectedRecording ? (
            <div className="space-y-5">
              <TeacherAudioInspector
                ref={inspectorRef}
                recording={selectedRecording}
                onTimeUpdate={handleTimeUpdate}
              />

              <TeacherFeedbackForm
                currentAudioSec={currentAudioSec}
                submitting={submitting}
                onSubmit={handleSubmitFeedback}
              />

              <Card elevation="sm" className="space-y-3.5 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Lịch sử nhận xét của bản thu này ({feedbacks.length})
                  </h3>
                  <Badge tone="indigo">Hiển thị ngay cho học viên</Badge>
                </div>
                <TeacherFeedbackList
                  feedbacks={feedbacks}
                  onSeekTimestamp={(sec) => inspectorRef.current?.seekTo(sec)}
                  onDelete={handleDeleteFeedback}
                />
              </Card>
            </div>
          ) : (
            <Card elevation="sm" className="flex items-center justify-center p-12 text-[14px] text-[var(--color-text-muted)]">
              Chọn một bản thu ở cột bên trái để nghe lại và viết nhận xét cho học viên.
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
