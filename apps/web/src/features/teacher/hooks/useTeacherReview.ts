"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SEED_RECORDINGS, SEED_STATS } from "@/data/seedData";
import { recordingService } from "@/features/recordings/api/recordingService";
import {
  feedbackService,
  type AddTeacherFeedbackInput,
} from "@/features/teacher/api/feedbackService";
import type { Recording, TeacherFeedback, UserStats } from "@/types/shadowing";

export type TeacherFilterTab = "all" | "pending" | "reviewed" | "needs_practice";

export function useTeacherReview() {
  const [recordings, setRecordings] = useState<Recording[]>(SEED_RECORDINGS);
  const [stats, setStats] = useState<UserStats>(SEED_STATS);
  const [selectedId, setSelectedId] = useState<string>(SEED_RECORDINGS[0]?.id ?? "");
  const [feedbacks, setFeedbacks] = useState<TeacherFeedback[]>([]);
  const [filter, setFilter] = useState<TeacherFilterTab>("all");
  const [search, setSearch] = useState("");
  const [currentAudioSec, setCurrentAudioSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([recordingService.list(undefined, 50), recordingService.getStats()]).then(
      ([rRes, sRes]) => {
        if (cancelled) return;
        setRecordings(rRes.recordings);
        setStats(sRes.stats);
        if (rRes.recordings.length > 0) {
          setSelectedId((prev) =>
            rRes.recordings.some((r) => r.id === prev) ? prev : rRes.recordings[0].id
          );
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    feedbackService.listByRecording(selectedId).then(({ feedbacks: list }) => {
      if (!cancelled) setFeedbacks(list);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const filteredRecordings = useMemo(() => {
    return recordings.filter((r) => {
      const st = r.reviewStatus ?? "pending";
      if (filter === "pending" && st !== "pending") return false;
      if (filter === "reviewed" && st === "pending") return false;
      if (filter === "needs_practice" && st !== "needs_practice") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return r.lessonTitle.toLowerCase().includes(q) || `take #${r.takeNumber}`.includes(q);
      }
      return true;
    });
  }, [recordings, filter, search]);

  const selectedRecording = useMemo(
    () => recordings.find((r) => r.id === selectedId) ?? filteredRecordings[0] ?? null,
    [recordings, selectedId, filteredRecordings]
  );

  const pendingCount = useMemo(
    () => recordings.filter((r) => (r.reviewStatus ?? "pending") === "pending").length,
    [recordings]
  );

  const handleSubmitFeedback = useCallback(
    async (payload: AddTeacherFeedbackInput) => {
      if (!selectedRecording) return;
      setSubmitting(true);
      try {
        const { feedback } = await feedbackService.create(selectedRecording.id, payload);
        setFeedbacks((prev) => [feedback, ...prev]);
        setRecordings((prev) =>
          prev.map((r) =>
            r.id === selectedRecording.id
              ? {
                  ...r,
                  feedbackCount: (r.feedbackCount ?? 0) + 1,
                  reviewStatus: payload.status,
                }
              : r
          )
        );
      } finally {
        setSubmitting(false);
      }
    },
    [selectedRecording]
  );

  const handleDeleteFeedback = useCallback(
    async (feedbackId: string) => {
      if (!selectedRecording) return;
      await feedbackService.delete(feedbackId);
      setFeedbacks((prev) => {
        const next = prev.filter((f) => f.id !== feedbackId);
        setRecordings((recs) =>
          recs.map((r) =>
            r.id === selectedRecording.id
              ? {
                  ...r,
                  feedbackCount: next.length,
                  reviewStatus: next[0]?.status ?? "pending",
                }
              : r
          )
        );
        return next;
      });
    },
    [selectedRecording]
  );

  return {
    recordings,
    filteredRecordings,
    selectedRecording,
    setSelectedId,
    stats,
    feedbacks,
    filter,
    setFilter,
    search,
    setSearch,
    pendingCount,
    reviewedCount: recordings.length - pendingCount,
    currentAudioSec,
    setCurrentAudioSec,
    submitting,
    handleSubmitFeedback,
    handleDeleteFeedback,
  };
}
