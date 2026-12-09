import { extractYouTubeVideoId } from "@/core/utils/format";
import { SEED_FEEDBACKS, SEED_LESSONS, SEED_RECORDINGS, SEED_STATS } from "@/data/seedData";
import type {
  FeedbackStatus,
  Lesson,
  Recording,
  TeacherFeedback,
  TimestampNote,
  TranscriptLine,
  UserStats,
} from "@/types/shadowing";

let localLessons: Lesson[] = [...SEED_LESSONS];
let localRecordings: Recording[] = [...SEED_RECORDINGS];
let localFeedbacks: TeacherFeedback[] = [...SEED_FEEDBACKS];

export const fallbackStore = {
  listLessons(params?: { category?: string; accent?: string; search?: string }): Lesson[] {
    return localLessons.filter((lesson) => {
      if (
        params?.category &&
        params.category !== "Tất cả" &&
        params.category !== "Tất cả bài học" &&
        lesson.category !== params.category
      ) {
        return false;
      }
      if (params?.accent && lesson.accent !== params.accent) return false;
      if (params?.search) {
        const term = params.search.toLowerCase();
        return (
          lesson.title.toLowerCase().includes(term) ||
          lesson.description.toLowerCase().includes(term)
        );
      }
      return true;
    });
  },

  getLesson(id: string): Lesson | null {
    return localLessons.find((l) => l.id === id) ?? localLessons[0] ?? null;
  },

  importYouTubeLesson(input: {
    youtubeUrl: string;
    title?: string;
    level?: string;
    accent?: string;
    category?: string;
  }): Lesson {
    const videoId = extractYouTubeVideoId(input.youtubeUrl);
    if (!videoId) {
      throw new Error(
        "Đường dẫn YouTube không hợp lệ. Vui lòng dán link dạng youtube.com/watch?v=... hoặc youtu.be/..."
      );
    }
    const created: Lesson = {
      id: `local-${videoId}-${Date.now()}`,
      title: input.title?.trim() || `YouTube Shadowing (${videoId})`,
      description:
        "Bài luyện Shadowing được nhúng trực tiếp từ YouTube với chế độ lặp đoạn A-B và thu âm so sánh.",
      youtubeVideoId: videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      channelName: "YouTube Import",
      level: input.level || "B1 Trung cấp",
      accent: input.accent || "US Accent",
      category: input.category || "Giao tiếp hàng ngày",
      durationSec: 180,
      learnerCount: 1,
      sentenceCount: 3,
      createdAt: new Date().toISOString(),
      transcript: [
        {
          id: `${videoId}-0`,
          lineIndex: 0,
          startSec: 0,
          endSec: 8,
          textEn: "Segment 1 (00:00 - 00:08) — Listen carefully and shadow the speaker's rhythm.",
          phonetics: "Bật lặp đoạn A-B và thu âm trực tiếp giọng nói của bạn.",
          textVi: "Đoạn 1: Nghe kỹ ngữ điệu người bản xứ và đọc đuổi theo nhịp câu.",
        },
        {
          id: `${videoId}-1`,
          lineIndex: 1,
          startSec: 8,
          endSec: 16,
          textEn: "Segment 2 (00:08 - 00:16) — Focus on connected speech and intonation.",
          phonetics: "Chú ý nối âm giữa các từ và nhấn trọng âm tự nhiên.",
          textVi: "Đoạn 2: Tập trung nối âm và lên xuống giọng cuối câu.",
        },
        {
          id: `${videoId}-2`,
          lineIndex: 2,
          startSec: 16,
          endSec: 24,
          textEn: "Segment 3 (00:16 - 00:24) — Record your voice and compare with the A/B deck.",
          phonetics: "So sánh sóng âm A/B giữa video gốc và bản thu của bạn.",
          textVi: "Đoạn 3: Thu âm giọng của bạn và nghe đối chiếu A/B với video gốc.",
        },
      ],
    };
    localLessons = [created, ...localLessons];
    return created;
  },

  updateTranscript(lessonId: string, lines: TranscriptLine[]): TranscriptLine[] {
    localLessons = localLessons.map((l) =>
      l.id === lessonId ? { ...l, transcript: lines, sentenceCount: lines.length } : l
    );
    return lines;
  },

  listRecordings(lessonId?: string, limit = 20): Recording[] {
    return (lessonId ? localRecordings.filter((r) => r.lessonId === lessonId) : localRecordings).slice(
      0,
      limit
    );
  },

  saveRecording(input: {
    lessonId: string;
    lessonTitle: string;
    accent: string;
    lineIndex: number;
    totalLines: number;
    durationMs: number;
    targetDurationMs: number;
    audioBlob: Blob | null;
    waveformPeaks: number[];
  }): Recording {
    const existingCount = localRecordings.filter((r) => r.lessonId === input.lessonId).length;
    const ratio = Math.abs(1 - input.durationMs / Math.max(input.targetDurationMs, 1000));
    const timingScore = Math.max(70, Math.min(97, Math.round(95 - ratio * 38)));
    const intonationScore = Math.max(75, Math.min(96, timingScore - 2));
    const clarityScore = Math.max(76, Math.min(96, timingScore - 1));
    const overallScore = Math.round(timingScore * 0.4 + intonationScore * 0.3 + clarityScore * 0.3);

    const rec: Recording = {
      id: `local-rec-${Date.now()}`,
      lessonId: input.lessonId,
      lessonTitle: input.lessonTitle,
      accent: input.accent,
      takeNumber: existingCount + 1,
      lineIndex: input.lineIndex,
      totalLines: input.totalLines,
      durationMs: input.durationMs,
      mimeType: input.audioBlob?.type || "audio/webm",
      overallScore,
      timingScore,
      intonationScore,
      clarityScore,
      waveformPeaks:
        input.waveformPeaks.length > 0
          ? input.waveformPeaks
          : [0.3, 0.6, 0.85, 0.55, 0.7, 0.9, 0.45, 0.6],
      coachingNote:
        overallScore >= 88
          ? "Khớp nhịp và ngữ điệu rất tự nhiên! Bấm So sánh A/B để nghe lại."
          : "Tốc độ nói ổn định! Lặp lại đoạn A-B thêm 1 lần để nối âm mượt hơn.",
      createdAt: new Date().toISOString(),
      hasAudio: Boolean(input.audioBlob),
      feedbackCount: 0,
      reviewStatus: "pending",
      localAudioUrl: input.audioBlob ? URL.createObjectURL(input.audioBlob) : undefined,
    };
    localRecordings = [rec, ...localRecordings];
    return rec;
  },

  deleteRecording(id: string): void {
    localRecordings = localRecordings.filter((r) => r.id !== id);
  },

  getUserStats(): UserStats {
    return SEED_STATS;
  },

  listTeacherFeedbacks(recordingId: string): TeacherFeedback[] {
    return localFeedbacks.filter((f) => f.recordingId === recordingId);
  },

  addTeacherFeedback(
    recordingId: string,
    input: {
      teacherName: string;
      rating: number;
      pronunciationScore: number;
      comment: string;
      timestampNotes: TimestampNote[];
      status: FeedbackStatus;
    }
  ): TeacherFeedback {
    const fb: TeacherFeedback = {
      id: `local-fb-${Date.now()}`,
      recordingId,
      teacherName: input.teacherName.trim() || "Cô Minh Anh",
      rating: input.rating,
      pronunciationScore: input.pronunciationScore,
      comment: input.comment.trim(),
      timestampNotes: input.timestampNotes,
      status: input.status,
      createdAt: new Date().toISOString(),
    };
    localFeedbacks = [fb, ...localFeedbacks];
    localRecordings = localRecordings.map((r) =>
      r.id === recordingId
        ? { ...r, feedbackCount: (r.feedbackCount ?? 0) + 1, reviewStatus: input.status }
        : r
    );
    return fb;
  },

  deleteTeacherFeedback(feedbackId: string): void {
    localFeedbacks = localFeedbacks.filter((f) => f.id !== feedbackId);
  },
};
