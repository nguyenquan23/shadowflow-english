"use client";

import React, { useEffect, useState } from "react";
import { Badge, Button, TrashIcon } from "@/design-system";
import { formatSeconds } from "@/core/utils/format";
import type { TranscriptLine } from "@/types/shadowing";

interface TranscriptListProps {
  lines: TranscriptLine[];
  activeIndex: number;
  videoDurationSec: number;
  currentVideoSec: number;
  completedScores: Record<number, number>;
  onSelectLine: (index: number) => void;
  onAddLine?: (line: Omit<TranscriptLine, "id" | "lineIndex">) => Promise<void>;
  onDeleteLine?: (index: number) => Promise<void>;
  onAutoSplitVideo?: (durationSec: number, chunkSec?: number) => Promise<void>;
}

export function TranscriptList({
  lines,
  activeIndex,
  videoDurationSec,
  currentVideoSec,
  completedScores,
  onSelectLine,
  onAddLine,
  onDeleteLine,
  onAutoSplitVideo,
}: TranscriptListProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [startSec, setStartSec] = useState("0");
  const [endSec, setEndSec] = useState("8");
  const [textEn, setTextEn] = useState("");
  const [textVi, setTextVi] = useState("");
  const [saving, setSaving] = useState(false);
  const [splitting, setSplitting] = useState(false);

  const lastEnd = lines.length > 0 ? Math.round(lines[lines.length - 1].endSec) : 0;
  const maxDur = videoDurationSec > 0 ? Math.round(videoDurationSec) : 0;
  const hasUncoveredTail = maxDur > 0 && lastEnd + 3 < maxDur;

  useEffect(() => {
    const nextStart = maxDur > 0 ? Math.min(lastEnd, Math.max(0, maxDur - 2)) : lastEnd;
    const nextEnd = maxDur > 0 ? Math.min(maxDur, nextStart + 8) : nextStart + 8;
    setStartSec(String(nextStart));
    setEndSec(String(Math.max(nextStart + 1, nextEnd)));
  }, [lastEnd, maxDur]);

  const handleUseCurrentTime = () => {
    const start = Math.floor(currentVideoSec);
    const end = maxDur > 0 ? Math.min(maxDur, start + 8) : start + 8;
    setStartSec(String(start));
    setEndSec(String(Math.max(start + 2, end)));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddLine || !textEn.trim()) return;
    setSaving(true);
    try {
      const s = Math.max(0, Number(startSec) || 0);
      const rawE = Number(endSec) || s + 8;
      const eVal = Math.max(s + 1, maxDur > 0 ? Math.min(maxDur, rawE) : rawE);
      await onAddLine({
        startSec: s,
        endSec: eVal,
        textEn: textEn.trim(),
        phonetics: "",
        textVi: textVi.trim(),
      });
      setTextEn("");
      setTextVi("");
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAutoSplit = async () => {
    if (!onAutoSplitVideo || maxDur <= 0) return;
    setSplitting(true);
    try {
      await onAutoSplitVideo(maxDur, 8);
    } finally {
      setSplitting(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Phụ đề đồng bộ ({lines.length} câu · Bấm để nhảy đoạn A-B)
        </span>

        <div className="flex flex-wrap items-center gap-3">
          {onAutoSplitVideo && maxDur > 0 && (
            <button
              type="button"
              disabled={splitting}
              onClick={handleAutoSplit}
              className="cursor-pointer rounded-full bg-[var(--color-bg-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-accent-orange)] transition-all hover:brightness-95 disabled:opacity-50"
            >
              {splitting
                ? "Đang chia đoạn..."
                : hasUncoveredTail
                  ? `Chia đều hết video (${formatSeconds(maxDur)})`
                  : `Chia lại đều 8s (${formatSeconds(maxDur)})`}
            </button>
          )}
          {onAddLine && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="cursor-pointer text-[12px] font-semibold text-[var(--color-brand-primary)] hover:underline"
            >
              {showAdd ? "Đóng" : "+ Thêm câu phụ đề"}
            </button>
          )}
        </div>
      </div>

      {hasUncoveredTail && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] px-3 py-2 text-[12px] text-[var(--color-brand-primary)]">
          <span>
            Phụ đề hiện mới phủ tới <strong>{formatSeconds(lastEnd)}</strong> / tổng video{" "}
            <strong>{formatSeconds(maxDur)}</strong>.
          </span>
          {onAutoSplitVideo && (
            <button
              type="button"
              disabled={splitting}
              onClick={handleAutoSplit}
              className="cursor-pointer font-semibold underline"
            >
              Tự động chia đủ tới {formatSeconds(maxDur)}
            </button>
          )}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] p-3.5"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--color-text-secondary)]">
            <span>
              Nhập mốc giây (0 – {maxDur > 0 ? `${maxDur}s` : "hết video"}) và câu tiếng Anh:
            </span>
            <button
              type="button"
              onClick={handleUseCurrentTime}
              className="cursor-pointer font-semibold text-[var(--color-brand-primary)] hover:underline"
            >
              Lấy mốc đang phát ({formatSeconds(currentVideoSec)})
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input
              type="number"
              min={0}
              max={maxDur > 0 ? maxDur : undefined}
              value={startSec}
              onChange={(e) => setStartSec(e.target.value)}
              placeholder="Bắt đầu (giây)"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[13px]"
            />
            <input
              type="number"
              min={1}
              max={maxDur > 0 ? maxDur : undefined}
              value={endSec}
              onChange={(e) => setEndSec(e.target.value)}
              placeholder="Kết thúc (giây)"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[13px]"
            />
            <input
              type="text"
              value={textEn}
              onChange={(e) => setTextEn(e.target.value)}
              placeholder="Câu tiếng Anh..."
              className="col-span-2 rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[13px]"
              required
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={textVi}
              onChange={(e) => setTextVi(e.target.value)}
              placeholder="Nghĩa tiếng Việt (không bắt buộc)..."
              className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[13px]"
            />
            <Button type="submit" size="sm" variant="primary" loading={saving}>
              Lưu câu phụ đề
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {lines.map((line, idx) => {
          const isActive = idx === activeIndex;
          const score = completedScores[idx];
          return (
            <div
              key={line.id || idx}
              onClick={() => onSelectLine(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectLine(idx);
                }
              }}
              className={`flex w-full cursor-pointer items-start justify-between gap-3.5 rounded-[var(--radius-md)] border px-3.5 py-3 text-left transition-all ${
                isActive
                  ? "border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-soft)]"
                  : "border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] hover:border-[var(--color-border-brand)]"
              }`}
            >
              <span
                className={`mt-0.5 shrink-0 font-mono text-[12px] font-semibold ${
                  isActive ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"
                }`}
              >
                {formatSeconds(line.startSec)}–{formatSeconds(line.endSec)}
              </span>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p
                  className={`${
                    isActive
                      ? "text-[16px] font-semibold text-[var(--color-text-primary)]"
                      : "text-[14px] font-medium text-[var(--color-text-primary)]"
                  }`}
                >
                  {line.textEn}
                </p>
                {isActive && line.phonetics && (
                  <p className="text-[13px] text-[var(--color-brand-primary)]">{line.phonetics}</p>
                )}
                {line.textVi && <p className="text-[13px] text-[var(--color-text-muted)]">{line.textVi}</p>}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {isActive ? (
                  <Badge tone="record">Đang luyện</Badge>
                ) : score ? (
                  <Badge tone="emerald">{score}% Đạt</Badge>
                ) : (
                  <Badge tone="neutral">Chờ luyện</Badge>
                )}
                {onDeleteLine && lines.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDeleteLine(idx);
                    }}
                    aria-label="Xóa câu phụ đề"
                    className="cursor-pointer rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-record-soft)] hover:text-[var(--color-status-record)]"
                  >
                    <TrashIcon size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
