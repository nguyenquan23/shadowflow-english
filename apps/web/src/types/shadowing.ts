export interface TranscriptLine {
  id: string;
  lineIndex: number;
  startSec: number;
  endSec: number;
  textEn: string;
  phonetics: string;
  textVi: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  channelName: string;
  level: string;
  accent: string;
  category: string;
  durationSec: number;
  learnerCount: number;
  sentenceCount: number;
  createdAt: string;
  transcript: TranscriptLine[];
}

export type ReviewStatus = "pending" | "needs_practice" | "good" | "excellent";
export type FeedbackStatus = "needs_practice" | "good" | "excellent";

export interface TimestampNote {
  timeSec: number;
  word: string;
  note: string;
}

export interface TeacherFeedback {
  id: string;
  recordingId: string;
  teacherName: string;
  rating: number;
  pronunciationScore: number;
  comment: string;
  timestampNotes: TimestampNote[];
  status: FeedbackStatus;
  createdAt: string;
}

export interface Recording {
  id: string;
  lessonId: string;
  lessonTitle: string;
  accent: string;
  takeNumber: number;
  lineIndex: number;
  totalLines: number;
  durationMs: number;
  mimeType: string;
  overallScore: number;
  timingScore: number;
  intonationScore: number;
  clarityScore: number;
  waveformPeaks: number[];
  coachingNote: string;
  createdAt: string;
  hasAudio: boolean;
  feedbackCount?: number;
  reviewStatus?: ReviewStatus;
  localAudioUrl?: string;
}

export interface UserStats {
  streakDays: number;
  totalRecordings: number;
  todayRecordings: number;
  avgMatchScore: number;
  weeklyMinutes: number;
  weeklyGoalMinutes: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  weekActivity: boolean[];
}

export type PlaybackSpeed = 0.75 | 1.0 | 1.25;
export type CompareMode = "native" | "mine" | "ab";
