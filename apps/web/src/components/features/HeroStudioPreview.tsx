import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PlayIcon, YouTubeIcon } from "@/components/ui/Icons";

const PREVIEW_NATIVE_BARS = [10, 18, 28, 36, 20, 14, 34, 42, 30, 16, 26, 38, 44, 24, 18, 36, 32, 16, 28, 40, 26, 18, 30, 38, 22, 14];
const PREVIEW_USER_BARS = [8, 16, 26, 34, 22, 12, 30, 40, 28, 18, 24, 36, 42, 26, 16, 34, 30, 18, 26, 12, 8, 8, 8, 8, 8, 8];

export function HeroStudioPreview() {
  return (
    <Card elevation="lg" borderTone="brand" className="space-y-4 rounded-[var(--radius-xl)] p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[17px] font-semibold text-[var(--color-text-primary)]">Coffee Shop Small Talk</p>
          <p className="text-[12px] text-[var(--color-text-muted)]">Trình độ B1 · Giọng Mỹ (US) · Câu 2 / 6</p>
        </div>
        <Badge tone="record">
          <span className="animate-record-dot h-2 w-2 rounded-full bg-[var(--color-status-record)]" />
          REC · Đang thu âm 00:14
        </Badge>
      </div>

      {/* Mini Embedded YouTube Frame */}
      <div
        className="flex h-[126px] flex-col justify-between rounded-[var(--radius-md)] px-4 py-3"
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
        }}
      >
        <div className="flex items-center justify-between text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-white">
            <YouTubeIcon size={20} />
            YouTube Embed · Everyday US English
          </span>
          <span className="text-[var(--color-text-on-dark-muted)]">A-B Loop: 00:08 - 00:14</span>
        </div>

        <div className="flex justify-center">
          <span className="flex h-8 w-11 items-center justify-center rounded-[8px] bg-red-600/90 text-white">
            <PlayIcon size={14} />
          </span>
        </div>

        <div className="relative h-1.5 w-full rounded-full bg-white/25">
          <div className="h-full w-[38%] rounded-full bg-red-600" />
          <div className="absolute top-0 left-[24%] h-full w-[16%] rounded-full bg-[var(--color-accent-amber)]" />
        </div>
      </div>

      {/* Synced Transcript Box */}
      <div className="space-y-1 rounded-[var(--radius-md)] border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] px-4 py-3.5">
        <p className="text-[19px] font-semibold text-[var(--color-text-primary)]">
          “Could I get an iced oat latte, please?”
        </p>
        <p className="text-[13px] text-[var(--color-brand-primary)]">/kud ai get uhn aist oht LAH-tay, pleez/</p>
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Nghĩa: Cho tôi một ly latte yến mạch đá nhé?
        </p>
      </div>

      {/* Dual Waveform Comparison */}
      <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-canvas)] p-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-[12px]">
            <span className="font-semibold text-[var(--color-brand-primary)]">Giọng bản xứ · Emma (US)</span>
            <span className="text-[var(--color-text-muted)]">00:04.2</span>
          </div>
          <div className="flex h-11 items-center gap-1" aria-hidden="true">
            {PREVIEW_NATIVE_BARS.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-[4px]"
                style={{
                  height: `${h}px`,
                  backgroundColor: i < 18 ? "var(--color-brand-primary)" : "var(--color-border-brand)",
                }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[12px]">
            <span className="font-semibold text-[var(--color-accent-orange)]">Bản thu của bạn · Take #3</span>
            <span className="font-semibold text-[var(--color-status-success)]">Độ khớp nhịp: 92%</span>
          </div>
          <div className="flex h-11 items-center gap-1" aria-hidden="true">
            {PREVIEW_USER_BARS.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-[4px]"
                style={{
                  height: `${h}px`,
                  backgroundColor: i < 18 ? "var(--color-accent-orange)" : "var(--color-border-default)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Mini Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="neutral">Tốc độ 1.0x</Badge>
          <Badge tone="indigo">Lặp câu: BẬT</Badge>
        </div>
        <span className="rounded-[var(--radius-md)] bg-[var(--color-status-record)] px-4 py-2 text-[13px] font-semibold text-white shadow-[var(--shadow-record-glow)]">
          Dừng &amp; Lưu
        </span>
        <Badge tone="emerald">92% Khớp nhịp</Badge>
      </div>
    </Card>
  );
}
