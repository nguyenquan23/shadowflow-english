"use client";

import React, { useState } from "react";
import { Badge } from "@/design-system";
import { Button } from "@/design-system";
import { LinkIcon, PauseIcon, PlayIcon, RepeatIcon, YouTubeIcon } from "@/design-system";
import { formatSeconds } from "@/core/utils/format";
import type { Lesson, PlaybackSpeed, TranscriptLine } from "@/types/shadowing";

interface YouTubeShadowPlayerProps {
  lesson: Lesson;
  activeLine: TranscriptLine | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: PlaybackSpeed;
  loopSegment: boolean;
  autoPause: boolean;
  onPlaySegment: () => void;
  onTogglePlay: () => void;
  onRewind: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onToggleLoop: () => void;
  onToggleAutoPause: () => void;
  onChangeYouTubeUrl: (newUrl: string) => Promise<void>;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1.0, 1.25];

export function YouTubeShadowPlayer({
  lesson,
  activeLine,
  containerRef,
  isPlaying,
  currentTime,
  duration,
  speed,
  loopSegment,
  autoPause,
  onPlaySegment,
  onTogglePlay,
  onRewind,
  onSpeedChange,
  onToggleLoop,
  onToggleAutoPause,
  onChangeYouTubeUrl,
}: YouTubeShadowPlayerProps) {
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState(lesson.youtubeUrl);
  const [submitting, setSubmitting] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const totalDur = duration > 0 ? duration : lesson.durationSec;
  const startSec = activeLine?.startSec ?? 0;
  const endSec = activeLine?.endSec ?? Math.min(10, totalDur);
  const abLeftPct = totalDur > 0 ? (startSec / totalDur) * 100 : 0;
  const abWidthPct = totalDur > 0 ? Math.max(4, ((endSec - startSec) / totalDur) * 100) : 15;
  const playedPct = totalDur > 0 ? Math.min(100, (currentTime / totalDur) * 100) : 0;

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setSubmitting(true);
    try {
      await onChangeYouTubeUrl(urlDraft);
      setEditingUrl(false);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : "Link YouTube không hợp lệ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* YouTube Source Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] px-3.5 py-2.5 sm:flex-row sm:items-center">
        {editingUrl ? (
          <form onSubmit={handleSaveUrl} className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--color-brand-primary)]"
            />
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" variant="primary" loading={submitting}>
                Nhúng video
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditingUrl(false)}>
                Hủy
              </Button>
            </div>
            {urlError && <span className="text-[12px] text-[var(--color-status-record)]">{urlError}</span>}
          </form>
        ) : (
          <>
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <YouTubeIcon size={24} className="shrink-0" />
              <LinkIcon size={15} className="shrink-0 text-[var(--color-text-muted)]" />
              <span className="truncate text-[13px] text-[var(--color-text-secondary)]">{lesson.youtubeUrl}</span>
              <Badge tone="emerald">Phụ đề EN/VI đã đồng bộ</Badge>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEditingUrl(true)} className="shrink-0">
              Đổi video YouTube
            </Button>
          </>
        )}
      </div>

      {/* Embedded YouTube Player Frame (16:9 responsive) */}
      <div className="relative overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-bg-stage-dark)]">
        <div className="aspect-video w-full">
          <div ref={containerRef} className="h-full w-full" />
        </div>

        {/* Active A-B Segment Pill */}
        {activeLine && (
          <div className="pointer-events-none absolute top-3 right-3 rounded-full border border-[var(--color-accent-orange)] bg-[rgba(15,23,42,0.82)] px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-sm">
            Đoạn lặp A-B: {formatSeconds(startSec)} - {formatSeconds(endSec)}
          </div>
        )}

        {/* Floating Synced Bilingual Subtitle Overlay */}
        {activeLine && (
          <div className="border-t border-white/10 bg-[rgba(15,23,42,0.94)] px-5 py-3.5 text-center">
            <p className="text-[18px] font-bold leading-snug text-white">“{activeLine.textEn}”</p>
            <p className="mt-1 text-[13px] text-[var(--color-text-on-dark-muted)]">
              {activeLine.phonetics}
              {activeLine.textVi ? ` · ${activeLine.textVi}` : ""}
            </p>

            {/* A-B Segment Timeline Visualizer */}
            <div className="mt-3 flex items-center gap-3 text-[11px] font-medium text-[var(--color-text-on-dark-muted)]">
              <span>{formatSeconds(currentTime)}</span>
              <div className="relative h-1.5 flex-1 rounded-full bg-white/20">
                <div
                  className="absolute top-0 left-0 h-full rounded-full bg-red-600"
                  style={{ width: `${playedPct}%` }}
                />
                <div
                  className="absolute -top-0.5 h-2.5 rounded-full bg-[var(--color-accent-amber)]/90"
                  style={{ left: `${abLeftPct}%`, width: `${abWidthPct}%` }}
                  title="Vùng lặp Shadowing A-B"
                />
              </div>
              <span>{formatSeconds(totalDur)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Shadowing Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            leftIcon={isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
            onClick={isPlaying || (!loopSegment && !autoPause) ? onTogglePlay : onPlaySegment}
          >
            {isPlaying ? "Tạm dừng" : loopSegment || autoPause ? "Phát đoạn A-B" : "Phát video"}
          </Button>
          <Button variant="secondary" size="md" onClick={onRewind}>
            Tua -3s
          </Button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-bg-subtle)] p-1">
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onSpeedChange(sp)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-3 py-1.5 text-[12px] font-semibold transition-all ${
                speed === sp
                  ? "bg-[var(--color-bg-surface)] text-[var(--color-brand-primary)] shadow-xs"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              {sp.toFixed(sp === 1 ? 1 : 2)}x
            </button>
          ))}
        </div>

        {/* Study Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onToggleLoop} className="cursor-pointer">
            <Badge tone={loopSegment ? "indigo" : "neutral"}>
              <RepeatIcon size={13} />
              Lặp câu: {loopSegment ? "BẬT" : "TẮT"}
            </Badge>
          </button>
          <button type="button" onClick={onToggleAutoPause} className="cursor-pointer">
            <Badge tone={autoPause ? "indigo" : "neutral"}>
              Tự dừng thu âm: {autoPause ? "BẬT" : "TẮT"}
            </Badge>
          </button>
        </div>
      </div>
    </div>
  );
}
