import { fallbackStore, httpClient, withOfflineFallback } from "@/core/api";
import type { FeedbackStatus, TeacherFeedback, TimestampNote } from "@/types/shadowing";

export interface AddTeacherFeedbackInput {
  teacherName: string;
  rating: number;
  pronunciationScore: number;
  comment: string;
  timestampNotes: TimestampNote[];
  status: FeedbackStatus;
}

export const feedbackService = {
  async listByRecording(
    recordingId: string
  ): Promise<{ feedbacks: TeacherFeedback[]; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () => httpClient.get<{ feedbacks: TeacherFeedback[] }>(`/recordings/${recordingId}/feedbacks`),
      () => ({ feedbacks: fallbackStore.listTeacherFeedbacks(recordingId) })
    );
    return { feedbacks: data.feedbacks, offline };
  },

  async create(
    recordingId: string,
    input: AddTeacherFeedbackInput
  ): Promise<{ feedback: TeacherFeedback; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () =>
        httpClient.post<{ feedback: TeacherFeedback }, AddTeacherFeedbackInput>(
          `/recordings/${recordingId}/feedbacks`,
          input
        ),
      () => ({ feedback: fallbackStore.addTeacherFeedback(recordingId, input) })
    );
    return { feedback: data.feedback, offline };
  },

  async delete(feedbackId: string): Promise<void> {
    await withOfflineFallback(
      () => httpClient.delete<{ deleted: boolean }>(`/feedbacks/${feedbackId}`),
      () => {
        fallbackStore.deleteTeacherFeedback(feedbackId);
        return { deleted: true };
      }
    );
  },
};
