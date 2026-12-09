"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatSeconds } from "@/lib/format";
import type { TranscriptLine } from "@/types/shadowing";

interface TranscriptListProps {
  lines: TranscriptLine[];
  activeIndex: number;
  completedScores: Record<number, number>;
  onSelectLine: (index: number) => void;
  onAddLine?: (line: Omit<TranscriptLine, "id" | "lineIndex">) => Promise<void>;
}

export function TranscriptList({
  lines,
  activeIndex,
  completedScores,
  onSelectLine,
  onAddLine,
}: TranscriptListProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [startSec, setStartSec] = useState(String(lines.length > 0 ? Math.round(lines[lines.length - 1].endSec) : 0));
  const [endSec, setEndSec] = useState(String(lines.length > 0 ? Math.round(lines[lines.length - 1].endSec + 8) : 8));
  const [textEn, setTextEn] = useState("");
  const [textVi, setTextVi] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddLine || !textEn.trim()) return;
    setSaving(true);
    try {
      await onAddLine({
        startSec: Number(startSec) || 0,
        endSec: Math.max((Number(startSec) || 0) + 2, Number(endSec) || 8),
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

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Phụ đề đồng bộ ({lines.length} câu · Bấm để nhảy đoạn A-B)
        </span>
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

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] p-3.5"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input
              type="number"
              min={0}
              value={startSec}
              onChange={(e) => setStartSec(e.target.value)}
              placeholder="Bắt đầu (giây)"
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-white px-2.5 py-1.5 text-[13px]"
            />
            <input
              type="number"
              min={1}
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
            <button
              key={line.id || idx}
              type="button"
              onClick={() => onSelectLine(idx)}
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
                {formatSeconds(line.startSec)}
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

              <div className="shrink-0">
                {isActive ? (
                  <Badge tone="record">Đang luyện</Badge>
                ) : score ? (
                  <Badge tone="emerald">{score}% Đạt</Badge>
                ) : (
                  <Badge tone="neutral">Chờ luyện</Badge>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
