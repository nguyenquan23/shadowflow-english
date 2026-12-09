"use client";

import { useRef } from "react";
import { formatMs, formatRelativeTime } from "@/core/utils/format";
import {
  AppSidebar,
  Badge,
  Card,
  ClockIcon,
  FlameIcon,
  MicIcon,
  SearchIcon,
  TargetIcon,
  type BadgeTone,
} from "@/design-system";
import { KpiStatCard } from "@/features/recordings";
import {
  TeacherAudioInspector,
  type TeacherAudioInspectorHandle,
} from "@/features/teacher/components/TeacherAudioInspector";
import { TeacherFeedbackForm } from "@/features/teacher/components/TeacherFeedbackForm";
import { TeacherFeedbackList } from "@/features/teacher/components/TeacherFeedbackList";
import {
  useTeacherReview,
  type TeacherFilterTab,
} from "@/features/teacher/hooks/useTeacherReview";
import type { ReviewStatus } from "@/types/shadowing";

const REVIEW_BADGE: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Chờ cô chấm", tone: "neutral" },
  needs_practice: { label: "Cần luyện thêm", tone: "amber" },
  good: { label: "Đạt yêu cầu", tone: "indigo" },
  excellent: { label: "Xuất sắc", tone: "emerald" },
};

export function TeacherReviewWorkspace() {
  const review = useTeacherReview();
  const inspectorRef = useRef<TeacherAudioInspectorHandle | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-canvas)] lg:flex-row">
      <AppSidebar stats={review.stats} />

      <main className="flex-1 space-y-6 px-6 py-8 lg:px-9">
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
              value={review.search}
              onChange={(e) => review.setSearch(e.target.value)}
              placeholder="Tìm tên bài học, Take #..."
              aria-label="Tìm bài ghi âm"
              className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiStatCard
            label="Tổng bản thu học viên"
            value={`${review.recordings.length} bài`}
            delta="Đồng bộ từ PostgreSQL & Supabase"
            deltaTone="brand"
            iconBg="var(--color-bg-brand-soft)"
            iconColor="var(--color-brand-primary)"
            icon={<MicIcon size={18} />}
          />
          <KpiStatCard
            label="Đang chờ cô nhận xét"
            value={`${review.pendingCount} bài`}
            delta={review.pendingCount > 0 ? "Ưu tiên chấm trước" : "Đã chấm hết bài mới"}
            deltaTone={review.pendingCount > 0 ? "muted" : "success"}
            iconBg="var(--color-bg-amber-soft)"
            iconColor="var(--color-accent-amber-dark)"
            icon={<ClockIcon size={18} />}
          />
          <KpiStatCard
            label="Đã gửi nhận xét"
            value={`${review.reviewedCount} bài`}
            delta="Học viên xem ngay trong Studio"
            deltaTone="success"
            iconBg="var(--color-bg-success-soft)"
            iconColor="var(--color-status-success)"
            icon={<TargetIcon size={18} />}
          />
          <KpiStatCard
            label="Điểm khớp TB lớp"
            value={`${review.stats.avgMatchScore}%`}
            delta="Ổn định tuần này"
            deltaTone="success"
            iconBg="var(--color-bg-accent-soft)"
            iconColor="var(--color-accent-orange)"
            icon={<FlameIcon size={18} />}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
          <Card elevation="sm" className="flex flex-col gap-3.5 p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", `Tất cả (${review.recordings.length})`],
                  ["pending", `Chờ chấm (${review.pendingCount})`],
                  ["reviewed", `Đã chấm (${review.reviewedCount})`],
                  ["needs_practice", "Cần luyện"],
                ] as [TeacherFilterTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => review.setFilter(tab)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                    review.filter === tab
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {review.filteredRecordings.map((rec) => {
                const isSelected = review.selectedRecording?.id === rec.id;
                const badge = REVIEW_BADGE[rec.reviewStatus ?? "pending"];
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => review.setSelectedId(rec.id)}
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
                      Take #{rec.takeNumber} · Câu {rec.lineIndex + 1}/{rec.totalLines} ·{" "}
                      {formatMs(rec.durationMs)}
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

              {review.filteredRecordings.length === 0 && (
                <p className="rounded-[var(--radius-md)] bg-[var(--color-bg-canvas)] p-5 text-center text-[13px] text-[var(--color-text-muted)]">
                  Không có bản thu nào khớp bộ lọc hiện tại.
                </p>
              )}
            </div>
          </Card>

          {review.selectedRecording ? (
            <div className="space-y-5">
              <TeacherAudioInspector
                ref={inspectorRef}
                recording={review.selectedRecording}
                onTimeUpdate={review.setCurrentAudioSec}
              />

              <TeacherFeedbackForm
                currentAudioSec={review.currentAudioSec}
                submitting={review.submitting}
                onSubmit={review.handleSubmitFeedback}
              />

              <Card elevation="sm" className="space-y-3.5 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Lịch sử nhận xét của bản thu này ({review.feedbacks.length})
                  </h3>
                  <Badge tone="indigo">Hiển thị ngay cho học viên</Badge>
                </div>
                <TeacherFeedbackList
                  feedbacks={review.feedbacks}
                  onSeekTimestamp={(sec) => inspectorRef.current?.seekTo(sec)}
                  onDelete={review.handleDeleteFeedback}
                />
              </Card>
            </div>
          ) : (
            <Card
              elevation="sm"
              className="flex items-center justify-center p-12 text-[14px] text-[var(--color-text-muted)]"
            >
              Chọn một bản thu ở cột bên trái để nghe lại và viết nhận xét cho học viên.
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
