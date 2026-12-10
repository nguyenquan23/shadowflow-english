"use client";

import Link from "next/link";
import { ROUTES } from "@/core/constants/routes";
import { Badge, Button, Card, ProgressBar } from "@/design-system";
import { RecordingRow } from "@/features/recordings";
import { TeacherFeedbackList } from "@/features/teacher";
import { YouTubeShadowPlayer } from "@/features/studio/components/YouTubeShadowPlayer";
import { TranscriptList } from "@/features/studio/components/TranscriptList";
import { DualWaveformDeck } from "@/features/studio/components/DualWaveformDeck";
import { ScoreAnalysisCard } from "@/features/studio/components/ScoreAnalysisCard";
import { useStudioSession } from "@/features/studio/hooks/useStudioSession";

interface StudioWorkspaceProps {
  lessonId: string;
}

export function StudioWorkspace({ lessonId }: StudioWorkspaceProps) {
  const session = useStudioSession(lessonId);

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)]">
      <header className="sticky top-0 z-20 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-3.5">
        <div className="mx-auto flex max-w-[1376px] flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={ROUTES.DASHBOARD}>
              <Button variant="secondary" size="sm">
                Quay lại kho bài học
              </Button>
            </Link>
            <h1 className="text-[19px] font-semibold text-[var(--color-text-primary)]">
              {session.lesson.title}
            </h1>
            <Badge tone="indigo">{session.lesson.level}</Badge>
            <Badge tone="amber">{session.lesson.accent}</Badge>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden w-[152px] space-y-1 sm:block">
              <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Mục tiêu ngày: {session.stats.todayMinutes} / {session.stats.dailyGoalMinutes} phút
              </p>
              <ProgressBar
                value={session.stats.todayMinutes}
                max={session.stats.dailyGoalMinutes}
                height="sm"
              />
            </div>
            <Badge tone="amber">Chuỗi {session.stats.streakDays} ngày</Badge>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-[13px] font-semibold text-white">
              QN
            </span>
          </div>
        </div>
      </header>

      {session.backendOffline && (
        <div className="border-b border-[var(--color-border-brand)] bg-[var(--color-bg-brand-soft)] px-6 py-2 text-center text-[12px] text-[var(--color-brand-primary)]">
          Đang chạy chế độ trình duyệt độc lập (chưa kết nối Go API Gateway).
        </div>
      )}

      <main className="mx-auto grid max-w-[1376px] gap-6 px-6 py-7 xl:grid-cols-[1fr_436px]">
        <div className="space-y-5">
          <Card elevation="sm" className="space-y-5 p-5">
            <YouTubeShadowPlayer
              lesson={session.lesson}
              activeLine={session.activeLine}
              containerRef={session.yt.containerRef}
              isPlaying={session.yt.isPlaying}
              currentTime={session.yt.currentTime}
              duration={session.yt.duration}
              speed={session.yt.speed}
              loopSegment={session.loopSegment}
              autoPause={session.autoPause}
              onPlaySegment={() => session.yt.playSegment(session.activeLine?.startSec ?? 0)}
              onTogglePlay={session.yt.togglePlay}
              onRewind={() => session.yt.rewind(3)}
              onSpeedChange={session.yt.setSpeed}
              onToggleLoop={session.toggleLoop}
              onToggleAutoPause={session.toggleAutoPause}
              onChangeYouTubeUrl={session.handleChangeYouTubeUrl}
            />

            <TranscriptList
              lines={session.lesson.transcript}
              activeIndex={session.activeLineIdx}
              videoDurationSec={session.yt.duration || session.lesson.durationSec}
              currentVideoSec={session.yt.currentTime}
              completedScores={session.completedScores}
              onSelectLine={session.handleSelectLine}
              onAddLine={session.handleAddLine}
              onDeleteLine={session.handleDeleteLine}
              onAutoSplitVideo={session.handleAutoSplitVideo}
            />
          </Card>

          <DualWaveformDeck
            channelName={session.lesson.channelName}
            accent={session.lesson.accent}
            takeNumber={session.nextTakeNum}
            targetDurationSec={
              session.activeLine ? session.activeLine.endSec - session.activeLine.startSec : 6
            }
            isRecording={session.recorder.isRecording}
            elapsedMs={session.recorder.elapsedMs}
            livePeaks={session.recorder.livePeaks}
            audioUrl={session.recorder.audioUrl}
            micError={session.recorder.micError}
            saving={session.saving}
            onStartRecording={() => {
              if (session.autoPause) {
                session.yt.pause();
              }
              void session.recorder.startRecording();
            }}
            onStopRecording={session.recorder.stopRecording}
            onResetRecording={session.recorder.resetRecording}
            onSaveRecording={session.handleSaveRecording}
            onPlayNativeSegment={() => session.yt.playSegment(session.activeLine?.startSec ?? 0)}
          />
        </div>

        <div className="space-y-5">
          <ScoreAnalysisCard recording={session.selectedRec} />

          <Card elevation="sm" borderTone="brand" className="space-y-3.5 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                Nhận xét của Cô giáo ({session.teacherFeedbacks.length})
              </h3>
              <Link href={ROUTES.TEACHER}>
                <Button variant="secondary" size="sm">
                  Góc Cô giáo
                </Button>
              </Link>
            </div>
            <TeacherFeedbackList
              feedbacks={session.teacherFeedbacks}
              emptyText="Bản thu này đang chờ cô giáo nhận xét. Cô có thể vào Góc Cô giáo để nghe và chấm điểm trực tiếp."
            />
          </Card>

          <Card elevation="sm" className="space-y-3.5 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                Bản thu của bài này ({session.recordings.length})
              </h3>
              <Badge tone="indigo">{session.backendOffline ? "Lưu cục bộ" : "Đã đồng bộ"}</Badge>
            </div>

            {session.recordings.length > 0 ? (
              <div className="space-y-2.5">
                {session.recordings.map((rec) => (
                  <RecordingRow
                    key={rec.id}
                    recording={rec}
                    isActive={session.selectedRec?.id === rec.id}
                    isPlaying={session.playingRecId === rec.id}
                    onSelect={session.setSelectedRec}
                    onPlayToggle={session.handlePlayToggleRec}
                    onDelete={session.handleDeleteRec}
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
