import { fallbackStore, httpClient, withOfflineFallback } from "@/core/api";
import type { Recording, UserStats } from "@/types/shadowing";

export interface SaveRecordingInput {
  lessonId: string;
  lessonTitle: string;
  accent: string;
  lineIndex: number;
  totalLines: number;
  durationMs: number;
  targetDurationMs: number;
  audioBlob: Blob | null;
  waveformPeaks: number[];
}

export const recordingService = {
  async list(lessonId?: string, limit = 20): Promise<{ recordings: Recording[]; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () =>
        httpClient.get<{ recordings: Recording[] }>("/recordings", {
          params: { lessonId, limit },
        }),
      () => ({ recordings: fallbackStore.listRecordings(lessonId, limit) })
    );
    return { recordings: data.recordings, offline };
  },

  async save(input: SaveRecordingInput): Promise<{ recording: Recording; offline: boolean }> {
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

    const { data, offline } = await withOfflineFallback(
      () => httpClient.postForm<{ recording: Recording }>("/recordings", form),
      () => ({ recording: fallbackStore.saveRecording(input) })
    );
    return { recording: data.recording, offline };
  },

  async delete(id: string): Promise<void> {
    await withOfflineFallback(
      () => httpClient.delete<{ deleted: boolean }>(`/recordings/${id}`),
      () => {
        fallbackStore.deleteRecording(id);
        return { deleted: true };
      }
    );
  },

  getAudioUrl(recording: Recording): string | null {
    if (recording.localAudioUrl) return recording.localAudioUrl;
    if (!recording.hasAudio) return null;
    return httpClient.buildUrl(`/recordings/${recording.id}/audio`);
  },

  async getStats(): Promise<{ stats: UserStats; offline: boolean }> {
    const { data, offline } = await withOfflineFallback(
      () => httpClient.get<{ stats: UserStats }>("/stats"),
      () => ({ stats: fallbackStore.getUserStats() })
    );
    return { stats: data.stats, offline };
  },
};
