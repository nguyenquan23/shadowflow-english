import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { YouTubeIcon } from "@/components/ui/Icons";
import { formatSeconds } from "@/lib/format";
import type { Lesson } from "@/types/shadowing";

const COVER_BARS = [14, 24, 38, 22, 46, 32, 18, 42, 50, 28, 36, 44, 20, 34, 48, 26, 16, 38, 30, 18, 28, 40, 22, 14];

interface LessonCardProps {
  lesson: Lesson;
}

export function LessonCard({ lesson }: LessonCardProps) {
  return (
    <Link href={`/studio/${lesson.id}`} className="group block no-underline">
      <Card
        elevation="sm"
        className="flex h-full flex-col overflow-hidden transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--color-border-brand)] group-hover:shadow-[var(--shadow-studio-lg)]"
      >
        {/* Waveform Cover */}
        <div className="flex h-[136px] flex-col justify-between bg-[var(--color-bg-brand-soft)] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="indigo">{lesson.level}</Badge>
              <Badge tone="amber">{lesson.accent}</Badge>
            </div>
            <YouTubeIcon size={20} />
          </div>

          <div className="flex h-[52px] items-center gap-[5px]" aria-hidden="true">
            {COVER_BARS.map((h, idx) => (
              <span
                key={idx}
                className="w-2 rounded-[4px] transition-all"
                style={{
                  height: `${h}px`,
                  backgroundColor: idx < 14 ? "var(--color-brand-primary)" : "var(--color-border-brand)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
          <div className="space-y-2">
            <h3 className="text-[17px] font-semibold leading-6 text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)]">
              {lesson.title}
            </h3>
            <p className="line-clamp-2 text-[13px] leading-5 text-[var(--color-text-secondary)]">
              {lesson.description}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 text-[12px]">
            <span className="font-medium text-[var(--color-text-muted)]">
              {formatSeconds(lesson.durationSec)} · {lesson.sentenceCount} câu · {(lesson.learnerCount / 1000).toFixed(1)}k lượt thu
            </span>
            <span className="text-[14px] font-semibold text-[var(--color-brand-primary)]">Luyện ngay</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
