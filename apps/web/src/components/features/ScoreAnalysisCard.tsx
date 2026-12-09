import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Recording } from "@/types/shadowing";

interface ScoreAnalysisCardProps {
  recording: Recording | null;
}

export function ScoreAnalysisCard({ recording }: ScoreAnalysisCardProps) {
  const overall = recording?.overallScore ?? 92;
  const timing = recording?.timingScore ?? 94;
  const intonation = recording?.intonationScore ?? 90;
  const clarity = recording?.clarityScore ?? 91;
  const takeNum = recording?.takeNumber ?? 3;
  const note =
    recording?.coachingNote ?? "Khớp nhịp & ngữ điệu rất tự nhiên! Tăng +8% so với lượt trước.";

  return (
    <Card elevation="sm" className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
          Phân tích bản thu · Take #{takeNum}
        </h3>
        <Badge tone={overall >= 85 ? "emerald" : "amber"}>
          {overall >= 88 ? "Xuất sắc" : overall >= 80 ? "Khá tốt" : "Cần lặp thêm"}
        </Badge>
      </div>

      {/* Score Banner */}
      <div className="flex items-center gap-4 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-soft)] px-4 py-3.5">
        <span className="text-[36px] font-bold leading-none text-[var(--color-brand-primary)]">
          {overall}%
        </span>
        <div className="space-y-0.5">
          <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
            {overall >= 88 ? "Khớp nhịp & ngữ điệu tự nhiên!" : "Đang tiến bộ đều đặn!"}
          </p>
          <p className="text-[12px] text-[var(--color-status-success)]">{note}</p>
        </div>
      </div>

      {/* 3 Metric Bars */}
      <div className="space-y-3">
        {[
          { label: "Độ khớp nhịp (Timing Sync)", value: timing, tone: "indigo" as const },
          { label: "Ngữ điệu lên xuống (Intonation)", value: intonation, tone: "orange" as const },
          { label: "Độ rõ âm cuối (Final Sounds)", value: clarity, tone: "emerald" as const },
        ].map((m) => (
          <div key={m.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[var(--color-text-secondary)]">{m.label}</span>
              <span className="font-semibold text-[var(--color-text-primary)]">{m.value}%</span>
            </div>
            <ProgressBar value={m.value} tone={m.tone} />
          </div>
        ))}
      </div>

      {/* Word Coaching Chips */}
      <div className="space-y-2 pt-1">
        <p className="text-[12px] font-medium text-[var(--color-text-muted)]">Gợi ý phát âm cụm từ:</p>
        <div className="flex flex-wrap gap-2">
          <Badge tone="emerald">Nối âm · Đạt</Badge>
          <Badge tone="emerald">Trọng âm câu · Đạt</Badge>
          <Badge tone="amber">Âm cuối /z/, /t/ · Chú ý rõ hơn</Badge>
        </div>
      </div>
    </Card>
  );
}
