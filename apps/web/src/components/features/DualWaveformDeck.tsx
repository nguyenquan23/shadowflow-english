"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MicIcon, PauseIcon, PlayIcon, StopIcon } from "@/components/ui/Icons";
import { formatMs } from "@/lib/format";
import type { CompareMode } from "@/types/shadowing";

const NATIVE_BARS = [
  10, 18, 30, 42, 26, 14, 34, 46, 32, 20, 28, 40, 48, 28, 16, 38, 34, 18,
  26, 44, 30, 22, 36, 42, 24, 16, 28, 38, 32, 18, 24, 36, 28, 14, 22, 30,
];

interface DualWaveformDeckProps {
  channelName: string;
  accent: string;
  takeNumber: number;
  targetDurationSec: number;
  isRecording: boolean;
  elapsedMs: number;
  livePeaks: number[];
  audioUrl: string | null;
  micError: string | null;
  saving: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onResetRecording: () => void;
  onSaveRecording: () => void;
  onPlayNativeSegment: () => void;
}

export function DualWaveformDeck({
  channelName,
  accent,
  takeNumber,
  targetDurationSec,
  isRecording,
  elapsedMs,
  livePeaks,
  audioUrl,
  micError,
  saving,
  onStartRecording,
  onStopRecording,
  onResetRecording,
  onSaveRecording,
  onPlayNativeSegment,
}: DualWaveformDeckProps) {
  const [compareMode, setCompareMode] = useState<CompareMode>("ab");
  const [playingMine, setPlayingMine] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlayCompare = () => {
    if (compareMode === "native") {
      onPlayNativeSegment();
      return;
    }
    if (!audioUrl) {
      onPlayNativeSegment();
      return;
    }

    if (playingMine && audioRef.current) {
      audioRef.current.pause();
      setPlayingMine(false);
      return;
    }

    const playMineAudio = () => {
      if (!audioRef.current) {
        audioRef.current = new Audio(audioUrl);
      } else {
        audioRef.current.src = audioUrl;
      }
      audioRef.current.onended = () => setPlayingMine(false);
      setPlayingMine(true);
      void audioRef.current.play();
    };

    if (compareMode === "ab") {
      onPlayNativeSegment();
      window.setTimeout(playMineAudio, Math.max(1500, Math.round(targetDurationSec * 1000)));
    } else {
      playMineAudio();
    }
  };

  return (
    <Card elevation="lg" borderTone="brand" className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
          Trạm Thu Âm &amp; So Sánh Sóng Âm
        </h2>

        {/* Compare Mode Switcher */}
        <div className="flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-bg-subtle)] p-1">
          {(
            [
              ["native", "Giọng mẫu"],
              ["mine", "Bản thu của tôi"],
              ["ab", "So sánh A/B"],
            ] as [CompareMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setCompareMode(mode)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                compareMode === mode
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Dual Waveform Canvas */}
      <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] p-4">
        {/* Track 1: Native */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--color-brand-primary)]">
              TRACK 1 · Giọng bản xứ ({channelName} · {accent})
            </span>
            <span className="text-[var(--color-text-muted)]">
              {targetDurationSec.toFixed(1)}s · Chuẩn nhịp
            </span>
          </div>
          <div className="flex h-12 items-center gap-[4px]" aria-hidden="true">
            {NATIVE_BARS.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-[4px]"
                style={{
                  height: `${h}px`,
                  backgroundColor: i < 26 ? "var(--color-brand-primary)" : "var(--color-border-brand)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Track 2: User Mic Recording */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--color-accent-orange)]">
              TRACK 2 · Bản thu của bạn (Take #{takeNumber})
            </span>
            {isRecording ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-status-record)]">
                <span className="animate-record-dot h-2 w-2 rounded-full bg-[var(--color-status-record)]" />
                REC · Đang ghi âm {formatMs(elapsedMs)}
              </span>
            ) : audioUrl ? (
              <span className="font-semibold text-[var(--color-status-success)]">
                Đã thu xong · {formatMs(elapsedMs)}
              </span>
            ) : (
              <span className="text-[var(--color-text-muted)]">Sẵn sàng thu âm</span>
            )}
          </div>

          <div className="flex h-12 items-center gap-[4px]" aria-hidden="true">
            {livePeaks.map((p, i) => (
              <span
                key={i}
                className="flex-1 rounded-[4px] transition-all duration-75"
                style={{
                  height: `${Math.max(8, Math.round(p * 46))}px`,
                  backgroundColor:
                    p > 0.14 ? "var(--color-accent-orange)" : "var(--color-border-default)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {micError && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-bg-record-soft)] px-3 py-2 text-[13px] font-medium text-[var(--color-status-record)]">
          {micError}
        </p>
      )}

      {/* Action Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-status-success)]" />
          <span>Mic sẵn sàng · WebAudio 48kHz</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {audioUrl && !isRecording && (
            <>
              <Button variant="secondary" size="md" onClick={onResetRecording}>
                Thu lại
              </Button>
              <Button
                variant="secondary"
                size="md"
                leftIcon={playingMine ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                onClick={handlePlayCompare}
              >
                {playingMine ? "Đang phát..." : compareMode === "ab" ? "Nghe So sánh A/B" : "Nghe lại"}
              </Button>
            </>
          )}

          {isRecording ? (
            <Button
              variant="record"
              size="lg"
              leftIcon={<StopIcon size={15} />}
              onClick={onStopRecording}
            >
              Dừng thu âm · {formatMs(elapsedMs)}
            </Button>
          ) : (
            <Button
              variant="record"
              size="lg"
              leftIcon={<MicIcon size={17} />}
              onClick={onStartRecording}
            >
              Bắt đầu thu âm
            </Button>
          )}
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={!audioUrl || isRecording}
          loading={saving}
          onClick={onSaveRecording}
        >
          Lưu bản thu
        </Button>
      </div>
    </Card>
  );
}
