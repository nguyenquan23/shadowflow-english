"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { formatMs, formatRelativeTime } from "@/lib/format";
import type { Recording } from "@/types/shadowing";

interface RecordingsTableProps {
  recordings: Recording[];
}

export function RecordingsTable({ recordings }: RecordingsTableProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleTogglePlay = (rec: Recording) => {
    if (playingId === rec.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    const url = shadowflowApi.getRecordingAudioUrl(rec);
    if (!url) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(url);
    } else {
      audioRef.current.src = url;
    }
    audioRef.current.onended = () => setPlayingId(null);
    setPlayingId(rec.id);
    void audioRef.current.play();
  };

  return (
    <Card id="recordings" elevation="sm" className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
          Bản thu Shadowing gần đây của tôi
        </h2>
        <Badge tone="indigo">{recordings.length} bản thu đã đồng bộ</Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="rounded-[var(--radius-sm)] bg-[var(--color-bg-canvas)] text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              <th className="rounded-l-[var(--radius-sm)] px-3 py-2.5">Bài học &amp; Lượt thu</th>
              <th className="px-3 py-2.5">Thời gian</th>
              <th className="px-3 py-2.5">Sóng âm</th>
              <th className="px-3 py-2.5">Độ khớp</th>
              <th className="px-3 py-2.5">Cô nhận xét</th>
              <th className="rounded-r-[var(--radius-sm)] px-3 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-default)]">
            {recordings.map((rec) => {
              const peaks = rec.waveformPeaks.length > 0 ? rec.waveformPeaks.slice(0, 14) : [0.3, 0.7, 0.5, 0.85, 0.6, 0.4, 0.75, 0.5, 0.65, 0.45, 0.8, 0.5, 0.6, 0.3];
              const playable = Boolean(shadowflowApi.getRecordingAudioUrl(rec));
              return (
                <tr key={rec.id} className="hover:bg-[var(--color-bg-canvas)]/60">
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={!playable}
                        onClick={() => handleTogglePlay(rec)}
                        aria-label="Phát bản thu"
                        className="flex h-8.5 w-8.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-bg-brand-soft)] text-[var(--color-brand-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {playingId === rec.id ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
                      </button>
                      <div>
                        <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {rec.lessonTitle} · Take #{rec.takeNumber}
                        </p>
                        <p className="text-[12px] text-[var(--color-text-muted)]">
                          Câu {rec.lineIndex + 1} / {rec.totalLines} · {rec.accent}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="text-[13px] text-[var(--color-text-primary)]">{formatRelativeTime(rec.createdAt)}</p>
                    <p className="text-[12px] text-[var(--color-text-muted)]">Thời lượng {formatMs(rec.durationMs)}</p>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-[3px]" aria-hidden="true">
                      {peaks.map((p, i) => (
                        <span
                          key={i}
                          className="w-1 rounded-full bg-[var(--color-accent-orange)]"
                          style={{ height: `${Math.max(6, Math.round(p * 24))}px` }}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <Badge tone={rec.overallScore >= 85 ? "emerald" : "amber"}>
                      {rec.overallScore}% Khớp
                    </Badge>
                  </td>
                  <td className="px-3 py-3.5">
                    {(rec.feedbackCount ?? 0) > 0 ? (
                      <Link href="/teacher">
                        <Badge tone="indigo">Đã nhận xét ({rec.feedbackCount})</Badge>
                      </Link>
                    ) : (
                      <Link href="/teacher">
                        <Badge tone="neutral">Chờ cô chấm</Badge>
                      </Link>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <Link href={`/studio/${rec.lessonId}`}>
                      <Button variant="secondary" size="sm">
                        So sánh A/B
                      </Button>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
