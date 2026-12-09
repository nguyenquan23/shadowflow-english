export const DEFAULT_LESSON_ID = "11111111-1111-1111-1111-111111111101";

export const ROUTES = {
  HOME: "/",
  LIBRARY: "/#library",
  HOW_IT_WORKS: "/#how-it-works",
  DASHBOARD: "/dashboard",
  DASHBOARD_RECORDINGS: "/dashboard#recordings",
  TEACHER: "/teacher",
  DEFAULT_STUDIO: `/studio/${DEFAULT_LESSON_ID}`,
  studio: (lessonId: string) => `/studio/${lessonId}`,
} as const;
