"use client";

import { Badge } from "@/components/ui/Badge";
import { PauseIcon, PlayIcon, TrashIcon } from "@/components/ui/Icons";
import { formatMs, formatRelativeTime } from "@/lib/format";
import type { Recording } from "@/types/shadowing";

interface RecordingRowProps {
  recording: Recording;
  isActive?: boolean;
  isPlaying?: boolean;
  onPlayToggle?: (rec: Recording) => void;
  onSelect?: (rec: Recording) => void;
  onDelete?: (id: string) => void;
}

export function RecordingRow({
  recording,
  isActive = false,
  isPlaying = false,
  onPlayToggle,
  onSelect,
  onDelete,
}: RecordingRowProps) {
  const peaks = recording.waveformPeaks.length > 0 ? recording.waveformPeaks.slice(0, 8) : [0.3, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4, 0.65];

  return (
    <div
      onClick={() => onSelect?.(recording)}
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 transition-colors ${
        isActive
          ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-soft)]"
          : "border-[var(--color-border-default)] bg-[var(--color-bg-surface)] hover:border-[var(--color-border-brand)]"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayToggle?.(recording);
          }}
          aria-label={isPlaying ? "Tạm dừng bản thu" : "Phát bản thu"}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-bg-brand-soft)] text-[var(--color-brand-primary)] transition-colors hover:bg-[var(--color-brand-primary)] hover:text-white"
        >
          {isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
        </button>

        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">
            Take #{recording.takeNumber} · Câu {recording.lineIndex + 1}
          </p>
          <p className="truncate text-[12px] text-[var(--color-text-muted)]">
            {formatRelativeTime(recording.createdAt)} · {formatMs(recording.durationMs)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <div className="hidden items-center gap-[3px] sm:flex" aria-hidden="true">
          {peaks.map((p, idx) => (
            <span
              key={idx}
              className="w-[3px] rounded-full bg-[var(--color-accent-orange)]"
              style={{ height: `${Math.max(6, Math.round(p * 22))}px` }}
            />
          ))}
        </div>
        <Badge tone={recording.overallScore >= 85 ? "emerald" : "amber"}>
          {recording.overallScore}% Khớp
        </Badge>
        {onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(recording.id);
            }}
            aria-label="Xóa bản thu"
            className="cursor-pointer rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-record-soft)] hover:text-[var(--color-status-record)]"
          >
            <TrashIcon size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
