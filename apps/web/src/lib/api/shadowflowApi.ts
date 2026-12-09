import type { FeedbackStatus, Lesson, Recording, TeacherFeedback, TimestampNote, TranscriptLine, UserStats } from "@/types/shadowing";
import { extractYouTubeVideoId } from "@/lib/format";
import { SEED_FEEDBACKS, SEED_LESSONS, SEED_RECORDINGS, SEED_STATS } from "@/lib/seedData";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

// In-memory local store when Go gRPC API Gateway is offline during standalone frontend preview
let localLessons: Lesson[] = [...SEED_LESSONS];
let localRecordings: Recording[] = [...SEED_RECORDINGS];
let localFeedbacks: TeacherFeedback[] = [...SEED_FEEDBACKS];

async function fetchJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: "no-store",
  });
  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errPayload.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const shadowflowApi = {
  async listLessons(params?: { category?: string; accent?: string; search?: string }): Promise<{
    lessons: Lesson[];
    offline: boolean;
  }> {
    const q = new URLSearchParams();
    if (params?.category) q.set("category", params.category);
    if (params?.accent) q.set("accent", params.accent);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString() ? `?${q.toString()}` : "";

    try {
      const data = await fetchJSON<{ lessons: Lesson[] }>(`/lessons${qs}`);
      return { lessons: data.lessons, offline: false };
    } catch {
      const filtered = localLessons.filter((l) => {
        if (params?.category && params.category !== "Tất cả" && params.category !== "Tất cả bài học" && l.category !== params.category) {
          return false;
        }
        if (params?.accent && l.accent !== params.accent) return false;
        if (params?.search) {
          const term = params.search.toLowerCase();
          return l.title.toLowerCase().includes(term) || l.description.toLowerCase().includes(term);
        }
        return true;
      });
      return { lessons: filtered, offline: true };
    }
  },

  async getLesson(id: string): Promise<{ lesson: Lesson | null; offline: boolean }> {
    try {
      const data = await fetchJSON<{ lesson: Lesson }>(`/lessons/${id}`);
      return { lesson: data.lesson, offline: false };
    } catch {
      const found = localLessons.find((l) => l.id === id) ?? localLessons[0] ?? null;
      return { lesson: found, offline: true };
    }
  },

  async importYouTubeLesson(input: {
    youtubeUrl: string;
    title?: string;
    level?: string;
    accent?: string;
    category?: string;
  }): Promise<{ lesson: Lesson; offline: boolean }> {
    try {
      const data = await fetchJSON<{ lesson: Lesson }>("/lessons/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      return { lesson: data.lesson, offline: false };
    } catch {
      const videoId = extractYouTubeVideoId(input.youtubeUrl);
      if (!videoId) {
        throw new Error("Đường dẫn YouTube không hợp lệ. Vui lòng dán link dạng youtube.com/watch?v=... hoặc youtu.be/...");
      }
      const created: Lesson = {
        id: `local-${videoId}-${Date.now()}`,
        title: input.title?.trim() || `YouTube Shadowing (${videoId})`,
        description: "Bài luyện Shadowing được nhúng trực tiếp từ YouTube với chế độ lặp đoạn A-B và thu âm so sánh.",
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
      return { lesson: created, offline: true };
    }
  },

  async updateTranscript(lessonId: string, lines: TranscriptLine[]): Promise<TranscriptLine[]> {
    try {
      const data = await fetchJSON<{ lines: TranscriptLine[] }>(`/lessons/${lessonId}/transcript`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      return data.lines;
    } catch {
      localLessons = localLessons.map((l) => (l.id === lessonId ? { ...l, transcript: lines, sentenceCount: lines.length } : l));
      return lines;
    }
  },

  async listRecordings(lessonId?: string, limit = 20): Promise<{ recordings: Recording[]; offline: boolean }> {
    const q = new URLSearchParams();
    if (lessonId) q.set("lessonId", lessonId);
    q.set("limit", String(limit));
    try {
      const data = await fetchJSON<{ recordings: Recording[] }>(`/recordings?${q.toString()}`);
      return { recordings: data.recordings, offline: false };
    } catch {
      const filtered = lessonId
        ? localRecordings.filter((r) => r.lessonId === lessonId).slice(0, limit)
        : localRecordings.slice(0, limit);
      return { recordings: filtered, offline: true };
    }
  },

  async saveRecording(input: {
    lessonId: string;
    lessonTitle: string;
    accent: string;
    lineIndex: number;
    totalLines: number;
    durationMs: number;
    targetDurationMs: number;
    audioBlob: Blob | null;
    waveformPeaks: number[];
  }): Promise<{ recording: Recording; offline: boolean }> {
    const form = new FormData();
    form.append("lessonId", input.lessonId);
    form.append("lessonTitle", input.lessonTitle);
    form.append("accent", input.accent);
    form.append("lineIndex", String(input.lineIndex));
    form.append("totalLines", String(input.totalLines));
    form.append("durationMs", String(input.durationMs));
    form.append("targetDurationMs", String(input.targetDurationMs));
    form.append("waveformPeaks", JSON.stringify(input.waveformPeaks));
    if (input.audioBlob) {
      form.append("mimeType", input.audioBlob.type || "audio/webm");
      form.append("audio", input.audioBlob, "shadowing-take.webm");
    }

    try {
      const data = await fetchJSON<{ recording: Recording }>("/recordings", {
        method: "POST",
        body: form,
      });
      return { recording: data.recording, offline: false };
    } catch {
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
        waveformPeaks: input.waveformPeaks.length > 0 ? input.waveformPeaks : [0.3, 0.6, 0.85, 0.55, 0.7, 0.9, 0.45, 0.6],
        coachingNote:
          overallScore >= 88
            ? "Khớp nhịp và ngữ điệu rất tự nhiên! Bấm So sánh A/B để nghe lại."
            : "Tốc độ nói ổn định! Lặp lại đoạn A-B thêm 1 lần để nối âm mượt hơn.",
        createdAt: new Date().toISOString(),
        hasAudio: Boolean(input.audioBlob),
        localAudioUrl: input.audioBlob ? URL.createObjectURL(input.audioBlob) : undefined,
      };
      localRecordings = [rec, ...localRecordings];
      return { recording: rec, offline: true };
    }
  },

  async deleteRecording(id: string): Promise<void> {
    try {
      await fetchJSON<{ deleted: boolean }>(`/recordings/${id}`, { method: "DELETE" });
    } catch {
      localRecordings = localRecordings.filter((r) => r.id !== id);
    }
  },

  getRecordingAudioUrl(recording: Recording): string | null {
    if (recording.localAudioUrl) return recording.localAudioUrl;
    if (!recording.hasAudio) return null;
    return `${API_BASE}/recordings/${recording.id}/audio`;
  },

  async getUserStats(): Promise<{ stats: UserStats; offline: boolean }> {
    try {
      const data = await fetchJSON<{ stats: UserStats }>("/stats");
      return { stats: data.stats, offline: false };
    } catch {
      return { stats: SEED_STATS, offline: true };
    }
  },

  async listTeacherFeedbacks(recordingId: string): Promise<{ feedbacks: TeacherFeedback[]; offline: boolean }> {
    try {
      const data = await fetchJSON<{ feedbacks: TeacherFeedback[] }>(`/recordings/${recordingId}/feedbacks`);
      return { feedbacks: data.feedbacks, offline: false };
    } catch {
      return {
        feedbacks: localFeedbacks.filter((f) => f.recordingId === recordingId),
        offline: true,
      };
    }
  },

  async addTeacherFeedback(
    recordingId: string,
    input: {
      teacherName: string;
      rating: number;
      pronunciationScore: number;
      comment: string;
      timestampNotes: TimestampNote[];
      status: FeedbackStatus;
    }
  ): Promise<{ feedback: TeacherFeedback; offline: boolean }> {
    try {
      const data = await fetchJSON<{ feedback: TeacherFeedback }>(`/recordings/${recordingId}/feedbacks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      return { feedback: data.feedback, offline: false };
    } catch {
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
      return { feedback: fb, offline: true };
    }
  },

  async deleteTeacherFeedback(feedbackId: string): Promise<void> {
    try {
      await fetchJSON<{ deleted: boolean }>(`/feedbacks/${feedbackId}`, { method: "DELETE" });
    } catch {
      localFeedbacks = localFeedbacks.filter((f) => f.id !== feedbackId);
    }
  },
};
