export const ENV = {
  API_BASE_URL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1",
  DEFAULT_REQUEST_TIMEOUT_MS: 20_000,
} as const;
