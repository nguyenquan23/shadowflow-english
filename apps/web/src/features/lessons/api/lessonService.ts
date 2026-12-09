import { fallbackStore, httpClient, withOfflineFallback } from "@/core/api";
import type { Lesson, TranscriptLine } from "@/types/shadowing";

export interface ListLessonsParams {
  category?: string;
  accent?: string;
  search?: string;
}

export interface ImportYouTubeLessonInput {
  youtubeUrl: string;
  title?: string;
  level?: string;
  accent?: string;
  category?: string;
}

export const lessonService = {
  async list(params?: ListLessonsParams): Promise<{ lessons: Lesson[]; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () =>
        httpClient.get<{ lessons: Lesson[] }>("/lessons", {
          params: {
            category: params?.category,
            accent: params?.accent,
            search: params?.search,
          },
        }),
      () => ({ lessons: fallbackStore.listLessons(params) })
    );
    return { lessons: data.lessons, offline };
  },

  async getById(id: string): Promise<{ lesson: Lesson | null; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () => httpClient.get<{ lesson: Lesson }>(`/lessons/${id}`),
      () => ({ lesson: fallbackStore.getLesson(id) })
    );
    return { lesson: data.lesson, offline };
  },

  async importYouTube(input: ImportYouTubeLessonInput): Promise<{ lesson: Lesson; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () => httpClient.post<{ lesson: Lesson }, ImportYouTubeLessonInput>("/lessons/youtube", input),
      () => ({ lesson: fallbackStore.importYouTubeLesson(input) })
    );
    return { lesson: data.lesson, offline };
  },

  async updateTranscript(lessonId: string, lines: TranscriptLine[]): Promise<TranscriptLine[]> {
    const { data } = await withOfflineFallback(
      () =>
        httpClient.put<{ lines: TranscriptLine[] }, { lines: TranscriptLine[] }>(
          `/lessons/${lessonId}/transcript`,
          { lines }
        ),
      () => ({ lines: fallbackStore.updateTranscript(lessonId, lines) })
    );
    return data.lines;
  },
};
