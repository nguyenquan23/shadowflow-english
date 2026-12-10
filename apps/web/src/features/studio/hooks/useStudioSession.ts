"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/core/constants/routes";
import { SEED_LESSONS, SEED_STATS } from "@/data/seedData";
import { lessonService } from "@/features/lessons/api/lessonService";
import { recordingService } from "@/features/recordings/api/recordingService";
import { feedbackService } from "@/features/teacher/api/feedbackService";
import { useYouTubePlayer } from "@/features/studio/hooks/useYouTubePlayer";
import { useAudioRecorder } from "@/features/studio/hooks/useAudioRecorder";
import type { Lesson, Recording, TeacherFeedback, TranscriptLine, UserStats } from "@/types/shadowing";

export function useStudioSession(lessonId: string) {
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson>(SEED_LESSONS[0]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [stats, setStats] = useState<UserStats>(SEED_STATS);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [selectedRec, setSelectedRec] = useState<Recording | null>(null);
  const [teacherFeedbacks, setTeacherFeedbacks] = useState<TeacherFeedback[]>([]);
  const [loopSegment, setLoopSegment] = useState(false);
  const [autoPause, setAutoPause] = useState(false);
  const [saving, setSaving] = useState(false);
  const [playingRecId, setPlayingRecId] = useState<string | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);

  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      lessonService.getById(lessonId),
      recordingService.list(lessonId, 20),
      recordingService.getStats(),
    ]).then(([lRes, rRes, sRes]) => {
      if (cancelled) return;
      if (lRes.lesson) {
        setLesson(lRes.lesson);
        setActiveLineIdx(0);
      }
      setRecordings(rRes.recordings);
      setSelectedRec(rRes.recordings[0] ?? null);
      setStats(sRes.stats);
      setBackendOffline(lRes.offline);
    });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  useEffect(() => {
    if (!selectedRec?.id) {
      setTeacherFeedbacks([]);
      return;
    }
    let cancelled = false;
    feedbackService.listByRecording(selectedRec.id).then(({ feedbacks }) => {
      if (!cancelled) setTeacherFeedbacks(feedbacks);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedRec?.id]);

  const activeLine: TranscriptLine | null =
    lesson.transcript[activeLineIdx] ?? lesson.transcript[0] ?? null;

  const handleTimeTick = useCallback(
    (nowSec: number) => {
      if (loopSegment || autoPause) return;
      const matchIdx = lesson.transcript.findIndex(
        (line) => nowSec >= line.startSec && nowSec < line.endSec
      );
      if (matchIdx !== -1 && matchIdx !== activeLineIdx) {
        setActiveLineIdx(matchIdx);
      }
    },
    [activeLineIdx, autoPause, lesson.transcript, loopSegment]
  );

  const recorder = useAudioRecorder();
  const yt = useYouTubePlayer({
    videoId: lesson.youtubeVideoId,
    segmentStart: activeLine?.startSec ?? 0,
    segmentEnd: activeLine?.endSec ?? 10,
    loopSegment,
    autoPauseAfterSegment: autoPause,
    onTimeTick: handleTimeTick,
  });

  const completedScores = useMemo(() => {
    const map: Record<number, number> = {};
    for (const r of recordings) {
      map[r.lineIndex] = Math.max(map[r.lineIndex] ?? 0, r.overallScore);
    }
    return map;
  }, [recordings]);

  const handleSelectLine = useCallback(
    (idx: number) => {
      setActiveLineIdx(idx);
      const line = lesson.transcript[idx];
      if (line) yt.playSegment(line.startSec);
    },
    [lesson.transcript, yt]
  );

  const handleSaveRecording = useCallback(async () => {
    if (!recorder.audioBlob) return;
    setSaving(true);
    try {
      const targetMs = activeLine ? Math.round((activeLine.endSec - activeLine.startSec) * 1000) : 5000;
      const { recording } = await recordingService.save({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        accent: lesson.accent,
        lineIndex: activeLineIdx,
        totalLines: lesson.transcript.length,
        durationMs: recorder.elapsedMs || 3000,
        targetDurationMs: targetMs,
        audioBlob: recorder.audioBlob,
        waveformPeaks: recorder.getDownsampledPeaks(16),
      });
      setRecordings((prev) => [recording, ...prev]);
      setSelectedRec(recording);
      recorder.resetRecording();
      const { stats: refreshed } = await recordingService.getStats();
      setStats(refreshed);
    } finally {
      setSaving(false);
    }
  }, [activeLine, activeLineIdx, lesson, recorder]);

  const handlePlayToggleRec = useCallback(
    (rec: Recording) => {
      if (playingRecId === rec.id) {
        playbackAudioRef.current?.pause();
        setPlayingRecId(null);
        return;
      }
      const url = recordingService.getAudioUrl(rec);
      if (!url) return;
      if (!playbackAudioRef.current) {
        playbackAudioRef.current = new Audio(url);
      } else {
        playbackAudioRef.current.src = url;
      }
      playbackAudioRef.current.onended = () => setPlayingRecId(null);
      setPlayingRecId(rec.id);
      void playbackAudioRef.current.play();
    },
    [playingRecId]
  );

  const handleDeleteRec = useCallback(
    async (id: string) => {
      await recordingService.delete(id);
      setRecordings((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (selectedRec?.id === id) setSelectedRec(next[0] ?? null);
        return next;
      });
    },
    [selectedRec?.id]
  );

  const handleChangeYouTubeUrl = useCallback(
    async (newUrl: string) => {
      const { lesson: imported } = await lessonService.importYouTube({ youtubeUrl: newUrl });
      router.push(ROUTES.studio(imported.id));
    },
    [router]
  );

  const handleAddLine = useCallback(
    async (newLine: Omit<TranscriptLine, "id" | "lineIndex">) => {
      const updatedList: TranscriptLine[] = [
        ...lesson.transcript,
        { ...newLine, id: `line-${Date.now()}`, lineIndex: lesson.transcript.length },
      ].sort((a, b) => a.startSec - b.startSec);
      const normalized = updatedList.map((l, i) => ({ ...l, lineIndex: i }));
      const saved = await lessonService.updateTranscript(lesson.id, normalized);
      setLesson((prev) => ({ ...prev, transcript: saved, sentenceCount: saved.length }));
    },
    [lesson.id, lesson.transcript]
  );

  const handleDeleteLine = useCallback(
    async (indexToRemove: number) => {
      const remaining = lesson.transcript
        .filter((_, idx) => idx !== indexToRemove)
        .map((l, i) => ({ ...l, lineIndex: i }));
      if (remaining.length === 0) return;
      const saved = await lessonService.updateTranscript(lesson.id, remaining);
      setLesson((prev) => ({ ...prev, transcript: saved, sentenceCount: saved.length }));
      setActiveLineIdx((prev) => Math.min(prev, saved.length - 1));
    },
    [lesson.id, lesson.transcript]
  );

  const handleAutoSplitVideo = useCallback(
    async (durationSec: number, chunkSec = 8) => {
      const total = Math.max(8, Math.round(durationSec));
      const step = total / chunkSec > 30 ? Math.ceil(total / 30) : chunkSec;
      const generated: TranscriptLine[] = [];
      let idx = 0;
      for (let start = 0; start < total; start += step) {
        const end = Math.min(total, start + step);
        if (end <= start) break;
        const fmt = (s: number) =>
          `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
        generated.push({
          id: `seg-${Date.now()}-${idx}`,
          lineIndex: idx,
          startSec: start,
          endSec: end,
          textEn: `Đoạn ${idx + 1} (${fmt(start)} – ${fmt(end)}) — Luyện nghe & Shadowing theo video`,
          phonetics: "Bấm vào đoạn này để nhảy video tới đúng mốc thời gian",
          textVi: "Bạn có thể bấm + Thêm câu phụ đề để nhập lời tiếng Anh cụ thể.",
        });
        idx++;
      }
      const saved = await lessonService.updateTranscript(lesson.id, generated);
      setLesson((prev) => ({ ...prev, durationSec: total, transcript: saved, sentenceCount: saved.length }));
      setActiveLineIdx(0);
    },
    [lesson.id]
  );

  return {
    lesson,
    recordings,
    stats,
    activeLineIdx,
    activeLine,
    selectedRec,
    setSelectedRec,
    teacherFeedbacks,
    loopSegment,
    toggleLoop: () => setLoopSegment((v) => !v),
    autoPause,
    toggleAutoPause: () => setAutoPause((v) => !v),
    saving,
    playingRecId,
    backendOffline,
    completedScores,
    nextTakeNum: (recordings[0]?.takeNumber ?? 0) + 1,
    yt,
    recorder,
    handleSelectLine,
    handleSaveRecording,
    handlePlayToggleRec,
    handleDeleteRec,
    handleChangeYouTubeUrl,
    handleAddLine,
    handleDeleteLine,
    handleAutoSplitVideo,
  };
}
