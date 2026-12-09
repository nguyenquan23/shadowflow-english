"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StarRating } from "@/components/ui/StarRating";
import { TrashIcon } from "@/components/ui/Icons";
import { formatSeconds } from "@/lib/format";
import type { FeedbackStatus, TimestampNote } from "@/types/shadowing";

const QUICK_COMMENTS = [
  "Nối âm tự nhiên và bám nhịp rất tốt!",
  "Cần bật rõ âm cuối /t/, /d/, /s/, /z/ hơn nữa.",
  "Chú ý ngữ điệu lên giọng ở câu hỏi Yes/No.",
  "Thử luyện lại đoạn A-B ở tốc độ 0.75x cho trôi chảy.",
];

const STATUS_OPTIONS: { value: FeedbackStatus; label: string }[] = [
  { value: "excellent", label: "Xuất sắc" },
  { value: "good", label: "Đạt yêu cầu" },
  { value: "needs_practice", label: "Cần luyện thêm" },
];

interface TeacherFeedbackFormProps {
  currentAudioSec: number;
  submitting: boolean;
  onSubmit: (payload: {
    teacherName: string;
    rating: number;
    pronunciationScore: number;
    comment: string;
    timestampNotes: TimestampNote[];
    status: FeedbackStatus;
  }) => Promise<void>;
}

export function TeacherFeedbackForm({
  currentAudioSec,
  submitting,
  onSubmit,
}: TeacherFeedbackFormProps) {
  const [teacherName, setTeacherName] = useState("Cô Minh Anh");
  const [rating, setRating] = useState(5);
  const [score, setScore] = useState(90);
  const [status, setStatus] = useState<FeedbackStatus>("excellent");
  const [comment, setComment] = useState("");
  const [notes, setNotes] = useState<TimestampNote[]>([]);
  const [noteWord, setNoteWord] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteTime, setNoteTime] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const handleCaptureTime = () => {
    setNoteTime(currentAudioSec.toFixed(1));
  };

  const handleAddTimestampNote = () => {
    if (!noteText.trim()) return;
    setNotes((prev) => [
      ...prev,
      {
        timeSec: Math.max(0, Number(noteTime) || 0),
        word: noteWord.trim(),
        note: noteText.trim(),
      },
    ]);
    setNoteWord("");
    setNoteText("");
  };

  const handleRemoveNote = (idx: number) => {
    setNotes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAppendQuick = (snippet: string) => {
    setComment((prev) => (prev.trim() ? `${prev.trim()} ${snippet}` : snippet));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setError("Vui lòng nhập nội dung nhận xét cho học viên.");
      return;
    }
    setError(null);
    await onSubmit({
      teacherName: teacherName.trim() || "Cô Minh Anh",
      rating,
      pronunciationScore: score,
      comment: comment.trim(),
      timestampNotes: notes,
      status,
    });
    setComment("");
    setNotes([]);
  };

  return (
    <Card elevation="sm" borderTone="brand" className="p-5">
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            Viết nhận xét &amp; Chấm điểm bản thu
          </h3>
          <input
            type="text"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            aria-label="Tên giáo viên"
            placeholder="Tên cô giáo..."
            className="w-[180px] rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)]"
          />
        </div>

        {/* Status + Rating + Score Row */}
        <div className="grid gap-4 rounded-[var(--radius-md)] bg-[var(--color-bg-canvas)] p-3.5 sm:grid-cols-3">
          <div className="space-y-1.5">
            <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Đánh giá chung</span>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    status === opt.value
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "border border-[var(--color-border-default)] bg-white text-[var(--color-text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Số sao ({rating}/5)</span>
            <div className="pt-0.5">
              <StarRating value={rating} onChange={setRating} size={20} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[var(--color-text-secondary)]">Điểm phát âm</span>
              <span className="font-bold text-[var(--color-brand-primary)]">{score}/100</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-full accent-[var(--color-brand-primary)]"
            />
          </div>
        </div>

        {/* Quick Feedback Chips */}
        <div className="space-y-1.5">
          <span className="text-[12px] font-medium text-[var(--color-text-muted)]">Mẫu nhận xét nhanh:</span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_COMMENTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAppendQuick(q)}
                className="cursor-pointer rounded-full border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-brand-primary)] transition-colors hover:bg-[var(--color-brand-primary)] hover:text-white"
              >
                + {q}
              </button>
            ))}
          </div>
        </div>

        {/* Main Comment Textarea */}
        <div className="space-y-1.5">
          <label htmlFor="teacher-comment" className="text-[13px] font-semibold text-[var(--color-text-primary)]">
            Nhận xét chi tiết của cô giáo
          </label>
          <textarea
            id="teacher-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Nhận xét về nhịp độ, nối âm, trọng âm câu và gợi ý để học viên cải thiện ở lượt thu tiếp theo..."
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-3 text-[14px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand-primary)]"
          />
          {error && <p className="text-[12px] font-medium text-[var(--color-status-record)]">{error}</p>}
        </div>

        {/* Timestamped Audio Note Builder */}
        <div className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[var(--color-text-primary)]">
              Gắn ghi chú phát âm theo mốc giây audio
            </span>
            <button
              type="button"
              onClick={handleCaptureTime}
              className="cursor-pointer rounded-full bg-[var(--color-bg-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-accent-orange)] hover:brightness-95"
            >
              Lấy mốc đang phát ({formatSeconds(currentAudioSec)})
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-[84px_140px_1fr_auto]">
            <input
              type="number"
              step="0.1"
              min="0"
              value={noteTime}
              onChange={(e) => setNoteTime(e.target.value)}
              placeholder="Giây"
              aria-label="Mốc giây"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 font-mono text-[12px]"
            />
            <input
              type="text"
              value={noteWord}
              onChange={(e) => setNoteWord(e.target.value)}
              placeholder="Từ/cụm từ (VD: please)"
              aria-label="Từ cần góp ý"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[12px]"
            />
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Góp ý ngắn tại mốc giây này..."
              aria-label="Nội dung góp ý"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[12px]"
            />
            <Button type="button" variant="secondary" size="sm" onClick={handleAddTimestampNote}>
              + Gắn mốc
            </Button>
          </div>

          {notes.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {notes.map((n, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-white px-3 py-1.5 text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[var(--color-bg-brand-soft)] px-1.5 py-0.5 font-mono font-semibold text-[var(--color-brand-primary)]">
                      {formatSeconds(n.timeSec)}
                    </span>
                    {n.word && <strong className="text-[var(--color-text-primary)]">“{n.word}”</strong>}
                    <span className="text-[var(--color-text-secondary)]">{n.note}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveNote(idx)}
                    aria-label="Xóa ghi chú"
                    className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-status-record)]"
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="md" loading={submitting}>
            Gửi nhận xét cho học viên
          </Button>
        </div>
      </form>
    </Card>
  );
}
