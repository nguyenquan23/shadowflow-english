"use client";

import Link from "next/link";
import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { formatMs, formatRelativeTime, formatSeconds } from "@/lib/format";
import type { Recording } from "@/types/shadowing";

export interface TeacherAudioInspectorHandle {
  seekTo: (sec: number) => void;
}

interface TeacherAudioInspectorProps {
  recording: Recording;
  onTimeUpdate: (sec: number) => void;
}

export const TeacherAudioInspector = forwardRef<TeacherAudioInspectorHandle, TeacherAudioInspectorProps>(
  function TeacherAudioInspector({ recording, onTimeUpdate }, ref) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentSec, setCurrentSec] = useState(0);
    const [speed, setSpeed] = useState<0.75 | 1.0>(1.0);

    const audioUrl = shadowflowApi.getRecordingAudioUrl(recording);
    const totalSec = Math.max(1, recording.durationMs / 1000);
    const peaks =
      recording.waveformPeaks.length > 0
        ? recording.waveformPeaks
        : [0.25, 0.5, 0.8, 0.6, 0.35, 0.72, 0.9, 0.65, 0.45, 0.7, 0.85, 0.55, 0.4, 0.62, 0.7, 0.35];

    useEffect(() => {
      setIsPlaying(false);
      setCurrentSec(0);
      onTimeUpdate(0);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }, [recording.id, onTimeUpdate]);

    useImperativeHandle(ref, () => ({
      seekTo(sec: number) {
        const clamped = Math.max(0, Math.min(totalSec, sec));
        setCurrentSec(clamped);
        onTimeUpdate(clamped);
        if (audioRef.current) {
          audioRef.current.currentTime = clamped;
          void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
        }
      },
    }));

    const handleTogglePlay = () => {
      if (!audioRef.current || !audioUrl) return;
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.playbackRate = speed;
        void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    };

    const handleSpeedChange = (next: 0.75 | 1.0) => {
      setSpeed(next);
      if (audioRef.current) audioRef.current.playbackRate = next;
    };

    const handleBarClick = (idx: number) => {
      const target = ((idx + 0.5) / peaks.length) * totalSec;
      setCurrentSec(target);
      onTimeUpdate(target);
      if (audioRef.current) audioRef.current.currentTime = target;
    };

    const progressRatio = Math.min(1, currentSec / totalSec);

    return (
      <Card elevation="sm" className="space-y-4 p-5">
        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setCurrentSec(t);
              onTimeUpdate(t);
            }}
            onEnded={() => setIsPlaying(false)}
          />
        )}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] font-semibold text-[var(--color-text-primary)]">
                {recording.lessonTitle} · Take #{recording.takeNumber}
              </h2>
              <Badge tone="amber">{recording.accent}</Badge>
              <Badge tone="indigo">Điểm máy: {recording.overallScore}%</Badge>
            </div>
            <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
              Câu {recording.lineIndex + 1} / {recording.totalLines} · Thời lượng {formatMs(recording.durationMs)} ·{" "}
              {formatRelativeTime(recording.createdAt)}
            </p>
          </div>

          <Link href={`/studio/${recording.lessonId}`}>
            <Button variant="secondary" size="sm">
              Mở video gốc
            </Button>
          </Link>
        </div>

        {/* Clickable Waveform Scrubber */}
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] p-4">
          <div className="flex h-14 items-center gap-1.5">
            {peaks.map((p, idx) => {
              const barProgress = idx / peaks.length;
              const isPlayed = barProgress <= progressRatio;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleBarClick(idx)}
                  aria-label={`Tua tới ${formatSeconds(((idx + 0.5) / peaks.length) * totalSec)}`}
                  className="flex h-full flex-1 cursor-pointer items-center justify-center"
                >
                  <span
                    className="w-full max-w-[14px] rounded-[4px] transition-colors"
                    style={{
                      height: `${Math.max(10, Math.round(p * 52))}px`,
                      backgroundColor: isPlayed ? "var(--color-accent-orange)" : "var(--color-border-brand)",
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Button
                variant="primary"
                size="sm"
                disabled={!audioUrl}
                leftIcon={isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
                onClick={handleTogglePlay}
              >
                {isPlaying ? "Tạm dừng" : audioUrl ? "Nghe bài thu học viên" : "Bản thu mẫu (chưa có file audio)"}
              </Button>
              <span className="font-mono text-[12px] font-semibold text-[var(--color-text-secondary)]">
                {formatSeconds(currentSec)} / {formatMs(recording.durationMs)}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface)] p-0.5">
              {([0.75, 1.0] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => handleSpeedChange(sp)}
                  className={`cursor-pointer rounded px-2.5 py-1 text-[11px] font-semibold ${
                    speed === sp
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    );
  }
);
