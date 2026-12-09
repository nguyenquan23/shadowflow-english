"use client";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { TrashIcon } from "@/components/ui/Icons";
import { StarRating } from "@/components/ui/StarRating";
import { formatRelativeTime, formatSeconds } from "@/lib/format";
import type { FeedbackStatus, TeacherFeedback } from "@/types/shadowing";

const STATUS_META: Record<FeedbackStatus, { label: string; tone: BadgeTone }> = {
  excellent: { label: "Xuất sắc", tone: "emerald" },
  good: { label: "Đạt yêu cầu", tone: "indigo" },
  needs_practice: { label: "Cần luyện thêm", tone: "amber" },
};

interface TeacherFeedbackListProps {
  feedbacks: TeacherFeedback[];
  emptyText?: string;
  onSeekTimestamp?: (sec: number) => void;
  onDelete?: (feedbackId: string) => void;
}

export function TeacherFeedbackList({
  feedbacks,
  emptyText = "Chưa có nhận xét nào từ cô giáo cho bản thu này.",
  onSeekTimestamp,
  onDelete,
}: TeacherFeedbackListProps) {
  if (feedbacks.length === 0) {
    return (
      <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-canvas)] p-4 text-[13px] text-[var(--color-text-muted)]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {feedbacks.map((fb) => {
        const meta = STATUS_META[fb.status] ?? STATUS_META.good;
        const initials = fb.teacherName
          .split(" ")
          .filter(Boolean)
          .slice(-2)
          .map((w) => w[0]?.toUpperCase())
          .join("");

        return (
          <Card key={fb.id} elevation="none" surface="canvas" className="space-y-3 p-4">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-[12px] font-bold text-white">
                  {initials || "GV"}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{fb.teacherName}</p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">{formatRelativeTime(fb.createdAt)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge tone={meta.tone}>{meta.label}</Badge>
                <Badge tone="indigo">{fb.pronunciationScore}/100</Badge>
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(fb.id)}
                    aria-label="Xóa nhận xét"
                    className="cursor-pointer rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-record-soft)] hover:text-[var(--color-status-record)]"
                  >
                    <TrashIcon size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <StarRating value={fb.rating} readOnly size={15} />
              <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                {fb.rating}/5 sao
              </span>
            </div>

            {/* Comment Body */}
            <p className="text-[14px] leading-6 text-[var(--color-text-primary)]">{fb.comment}</p>

            {/* Timestamped Pronunciation Notes */}
            {fb.timestampNotes && fb.timestampNotes.length > 0 && (
              <div className="space-y-1.5 border-t border-[var(--color-border-default)] pt-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Ghi chú theo mốc giây ({fb.timestampNotes.length})
                </p>
                <div className="space-y-1.5">
                  {fb.timestampNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface)] px-3 py-2 text-[13px]"
                    >
                      <button
                        type="button"
                        onClick={() => onSeekTimestamp?.(note.timeSec)}
                        disabled={!onSeekTimestamp}
                        className="shrink-0 cursor-pointer rounded bg-[var(--color-bg-brand-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary)] hover:text-white disabled:cursor-default disabled:hover:bg-[var(--color-bg-brand-soft)] disabled:hover:text-[var(--color-brand-primary)]"
                      >
                        {formatSeconds(note.timeSec)}
                      </button>
                      <div className="min-w-0 flex-1">
                        {note.word && (
                          <span className="mr-1.5 font-semibold text-[var(--color-text-primary)]">
                            “{note.word}”
                          </span>
                        )}
                        <span className="text-[var(--color-text-secondary)]">{note.note}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
