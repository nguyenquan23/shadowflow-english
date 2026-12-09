"use client";

import { useParams } from "next/navigation";
import { DEFAULT_LESSON_ID } from "@/core/constants/routes";
import { StudioWorkspace } from "@/features/studio";

export default function ShadowingStudioPage() {
  const params = useParams<{ id: string }>();
  const lessonId = params?.id || DEFAULT_LESSON_ID;

  return <StudioWorkspace lessonId={lessonId} />;
}
