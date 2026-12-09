"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { YouTubeIcon } from "@/components/ui/Icons";
import { shadowflowApi } from "@/lib/api/shadowflowApi";

interface YouTubeImportBarProps {
  variant?: "hero" | "banner";
  onImported?: (lessonId: string) => void;
}

export function YouTubeImportBar({ variant = "hero", onImported }: YouTubeImportBarProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError("Vui lòng dán đường dẫn video YouTube.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { lesson } = await shadowflowApi.importYouTubeLesson({ youtubeUrl: url.trim() });
      setUrl("");
      if (onImported) {
        onImported(lesson.id);
      } else {
        router.push(`/studio/${lesson.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nhập video YouTube.");
    } finally {
      setLoading(false);
    }
  };

  if (variant === "banner") {
    return (
      <div className="rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
              <YouTubeIcon size={26} />
            </div>
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                Luyện Shadowing từ video YouTube bất kỳ
              </h2>
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                Dán URL YouTube để tách phụ đề đồng bộ EN/VI, bật lặp đoạn A-B và thu âm trực tiếp.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              aria-label="Đường dẫn YouTube"
              className="h-[42px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3.5 text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand-primary)] sm:w-[290px]"
            />
            <Button type="submit" variant="primary" size="md" loading={loading} className="shrink-0">
              Nhập &amp; Luyện
            </Button>
          </form>
        </div>
        {error && <p className="mt-2 text-[12px] font-medium text-[var(--color-status-record)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-border-brand)] bg-[var(--color-bg-surface)] p-2 pl-4 shadow-[var(--shadow-card-sm)] sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5">
          <YouTubeIcon size={24} className="shrink-0" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Dán link video YouTube để luyện Shadowing..."
            aria-label="Link video YouTube"
            className="w-full bg-transparent py-2 text-[14px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
          />
        </div>
        <Button type="submit" variant="primary" size="md" loading={loading} className="shrink-0">
          Mở phòng luyện
        </Button>
      </form>
      {error && <p className="text-[12px] font-medium text-[var(--color-status-record)]">{error}</p>}
    </div>
  );
}
