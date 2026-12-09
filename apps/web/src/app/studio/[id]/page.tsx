"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { YouTubeShadowPlayer } from "@/components/features/YouTubeShadowPlayer";
import { TranscriptList } from "@/components/features/TranscriptList";
import { DualWaveformDeck } from "@/components/features/DualWaveformDeck";
import { ScoreAnalysisCard } from "@/components/features/ScoreAnalysisCard";
import { RecordingRow } from "@/components/features/RecordingRow";
import { TeacherFeedbackList } from "@/components/features/TeacherFeedbackList";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { shadowflowApi } from "@/lib/api/shadowflowApi";
import { SEED_LESSONS, SEED_STATS } from "@/lib/seedData";
import type { Lesson, Recording, TeacherFeedback, TranscriptLine, UserStats } from "@/types/shadowing";

export default function ShadowingStudioPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const lessonId = params?.id || SEED_LESSONS[0].id;

  const [lesson, setLesson] = useState<Lesson>(SEED_LESSONS[0]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [stats, setStats] = useState<UserStats>(SEED_STATS);
  const [activeLineIdx, setActiveLineIdx] = useState(1);
  const [selectedRec, setSelectedRec] = useState<Recording | null>(null);
  const [teacherFeedbacks, setTeacherFeedbacks] = useState<TeacherFeedback[]>([]);
  const [loopSegment, setLoopSegment] = useState(true);
  const [autoPause, setAutoPause] = useState(true);
  const [saving, setSaving] = useState(false);
  const [playingRecId, setPlayingRecId] = useState<string | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);

  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      shadowflowApi.getLesson(lessonId),
      shadowflowApi.listRecordings(lessonId, 20),
      shadowflowApi.getUserStats(),
    ]).then(([lRes, rRes, sRes]) => {
      if (cancelled) return;
      if (lRes.lesson) {
        setLesson(lRes.lesson);
        setActiveLineIdx(lRes.lesson.transcript.length > 1 ? 1 : 0);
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
    shadowflowApi.listTeacherFeedbacks(selectedRec.id).then(({ feedbacks }) => {
      if (!cancelled) setTeacherFeedbacks(feedbacks);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedRec?.id]);

  const activeLine: TranscriptLine | null = lesson.transcript[activeLineIdx] ?? lesson.transcript[0] ?? null;

  const recorder = useAudioRecorder();

  const yt = useYouTubePlayer({
    videoId: lesson.youtubeVideoId,
    segmentStart: activeLine?.startSec ?? 0,
    segmentEnd: activeLine?.endSec ?? 10,
    loopSegment,
    autoPauseAfterSegment: autoPause,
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

  const handleSaveRecording = async () => {
    if (!recorder.audioBlob) return;
    setSaving(true);
    try {
      const targetMs = activeLine ? Math.round((activeLine.endSec - activeLine.startSec) * 1000) : 5000;
      const { recording } = await shadowflowApi.saveRecording({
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
      const { stats: refreshedStats } = await shadowflowApi.getUserStats();
      setStats(refreshedStats);
    } finally {
      setSaving(false);
    }
  };

  const handlePlayToggleRec = (rec: Recording) => {
    if (playingRecId === rec.id) {
      playbackAudioRef.current?.pause();
      setPlayingRecId(null);
      return;
    }
    const url = shadowflowApi.getRecordingAudioUrl(rec);
    if (!url) return;
    if (!playbackAudioRef.current) {
      playbackAudioRef.current = new Audio(url);
    } else {
      playbackAudioRef.current.src = url;
    }
    playbackAudioRef.current.onended = () => setPlayingRecId(null);
    setPlayingRecId(rec.id);
    void playbackAudioRef.current.play();
  };

  const handleDeleteRec = async (id: string) => {
    await shadowflowApi.deleteRecording(id);
    setRecordings((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (selectedRec?.id === id) setSelectedRec(next[0] ?? null);
      return next;
    });
  };

  const handleChangeYouTubeUrl = async (newUrl: string) => {
    const { lesson: imported } = await shadowflowApi.importYouTubeLesson({ youtubeUrl: newUrl });
    router.push(`/studio/${imported.id}`);
  };

  const handleAddLine = async (newLine: Omit<TranscriptLine, "id" | "lineIndex">) => {
    const updatedList: TranscriptLine[] = [
      ...lesson.transcript,
      { ...newLine, id: `line-${Date.now()}`, lineIndex: lesson.transcript.length },
    ];
    const saved = await shadowflowApi.updateTranscript(lesson.id, updatedList);
    setLesson((prev) => ({ ...prev, transcript: saved, sentenceCount: saved.length }));
  };

  const nextTakeNum = (recordings[0]?.takeNumber ?? 0) + 1;

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)]">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-3.5">
        <div className="mx-auto flex max-w-[1376px] flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/dashboard">
              <Button variant="secondary" size="sm">
                Quay lại kho bài học
              </Button>
            </Link>
            <h1 className="text-[19px] font-semibold text-[var(--color-text-primary)]">{lesson.title}</h1>
            <Badge tone="indigo">{lesson.level}</Badge>
            <Badge tone="amber">{lesson.accent}</Badge>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden w-[152px] space-y-1 sm:block">
              <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Mục tiêu ngày: {stats.todayMinutes} / {stats.dailyGoalMinutes} phút
              </p>
              <ProgressBar value={stats.todayMinutes} max={stats.dailyGoalMinutes} height="sm" />
            </div>
            <Badge tone="amber">Chuỗi {stats.streakDays} ngày</Badge>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-[13px] font-semibold text-white">
              QN
            </span>
          </div>
        </div>
      </header>

      {backendOffline && (
        <div className="border-b border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] px-6 py-2 text-center text-[12px] text-[var(--color-brand-primary)]">
          Đang chạy chế độ trình duyệt độc lập (chưa kết nối Go API Gateway `:8080`). Chạy{" "}
          <code className="font-semibold">docker compose up --build</code> để đồng bộ PostgreSQL &amp; gRPC.
        </div>
      )}

      {/* Main 2-Column Studio Workspace */}
      <main className="mx-auto grid max-w-[1376px] gap-6 px-6 py-7 xl:grid-cols-[1fr_436px]">
        {/* Left Column */}
        <div className="space-y-5">
          <Card elevation="sm" className="space-y-5 p-5">
            <YouTubeShadowPlayer
              lesson={lesson}
              activeLine={activeLine}
              containerRef={yt.containerRef}
              isPlaying={yt.isPlaying}
              currentTime={yt.currentTime}
              duration={yt.duration}
              speed={yt.speed}
              loopSegment={loopSegment}
              autoPause={autoPause}
              onPlaySegment={() => yt.playSegment(activeLine?.startSec ?? 0)}
              onTogglePlay={yt.togglePlay}
              onRewind={() => yt.rewind(3)}
              onSpeedChange={yt.setSpeed}
              onToggleLoop={() => setLoopSegment((v) => !v)}
              onToggleAutoPause={() => setAutoPause((v) => !v)}
              onChangeYouTubeUrl={handleChangeYouTubeUrl}
            />

            <TranscriptList
              lines={lesson.transcript}
              activeIndex={activeLineIdx}
              completedScores={completedScores}
              onSelectLine={handleSelectLine}
              onAddLine={handleAddLine}
            />
          </Card>

          <DualWaveformDeck
            channelName={lesson.channelName}
            accent={lesson.accent}
            takeNumber={nextTakeNum}
            targetDurationSec={activeLine ? activeLine.endSec - activeLine.startSec : 6}
            isRecording={recorder.isRecording}
            elapsedMs={recorder.elapsedMs}
            livePeaks={recorder.livePeaks}
            audioUrl={recorder.audioUrl}
            micError={recorder.micError}
            saving={saving}
            onStartRecording={() => {
              yt.pause();
              void recorder.startRecording();
            }}
            onStopRecording={recorder.stopRecording}
            onResetRecording={recorder.resetRecording}
            onSaveRecording={handleSaveRecording}
            onPlayNativeSegment={() => yt.playSegment(activeLine?.startSec ?? 0)}
          />
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-5">
          <ScoreAnalysisCard recording={selectedRec} />

          {/* Teacher Feedback Card for Selected Take */}
          <Card elevation="sm" borderTone="brand" className="space-y-3.5 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                Nhận xét của Cô giáo ({teacherFeedbacks.length})
              </h3>
              <Link href="/teacher">
                <Button variant="secondary" size="sm">
                  Góc Cô giáo
                </Button>
              </Link>
            </div>
            <TeacherFeedbackList
              feedbacks={teacherFeedbacks}
              emptyText="Bản thu này đang chờ cô giáo nhận xét. Cô có thể vào Góc Cô giáo để nghe và chấm điểm trực tiếp."
            />
          </Card>

          <Card elevation="sm" className="space-y-3.5 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                Bản thu của bài này ({recordings.length})
              </h3>
              <Badge tone="indigo">{backendOffline ? "Lưu cục bộ" : "Đã đồng bộ"}</Badge>
            </div>

            {recordings.length > 0 ? (
              <div className="space-y-2.5">
                {recordings.map((rec) => (
                  <RecordingRow
                    key={rec.id}
                    recording={rec}
                    isActive={selectedRec?.id === rec.id}
                    isPlaying={playingRecId === rec.id}
                    onSelect={setSelectedRec}
                    onPlayToggle={handlePlayToggleRec}
                    onDelete={handleDeleteRec}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-[var(--radius-md)] bg-[var(--color-bg-canvas)] p-4 text-[13px] text-[var(--color-text-muted)]">
                Chưa có bản thu nào cho bài học này. Bấm <strong>Bắt đầu thu âm</strong> để ghi lại lượt shadowing đầu tiên!
              </p>
            )}

            <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">
              Mọi bản thu được nén chuẩn WebM/Opus và lưu qua gRPC Recording Service để bạn nghe lại bất kỳ lúc nào.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
