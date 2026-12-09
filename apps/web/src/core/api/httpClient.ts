import { ENV } from "@/core/config/env";

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface RequestOptions {
  params?: QueryParams;
  headers?: HeadersInit;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export class ApiError extends Error {
  readonly status: number;
  readonly isNetworkError: boolean;

  constructor(message: string, status: number, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function isOfflineError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.isNetworkError || error.status >= 500;
  }
  return error instanceof TypeError;
}

export class HttpClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  buildUrl(path: string, params?: QueryParams): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    if (!params) return url;

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value));
      }
    }
    const qs = searchParams.toString();
    return qs ? `${url}?${qs}` : url;
  }

  get<TResponse>(path: string, options?: RequestOptions): Promise<TResponse> {
    return this.request<TResponse>("GET", path, undefined, options);
  }

  post<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions
  ): Promise<TResponse> {
    return this.request<TResponse>("POST", path, body, options);
  }

  put<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions
  ): Promise<TResponse> {
    return this.request<TResponse>("PUT", path, body, options);
  }

  patch<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions
  ): Promise<TResponse> {
    return this.request<TResponse>("PATCH", path, body, options);
  }

  delete<TResponse = { deleted: boolean }>(
    path: string,
    options?: RequestOptions
  ): Promise<TResponse> {
    return this.request<TResponse>("DELETE", path, undefined, options);
  }

  postForm<TResponse>(
    path: string,
    formData: FormData,
    options?: RequestOptions
  ): Promise<TResponse> {
    return this.request<TResponse>("POST", path, formData, options);
  }

  private async request<TResponse>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<TResponse> {
    const url = this.buildUrl(path, options?.params);
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

    const headers = new Headers(options?.headers);
    if (body !== undefined && !isFormData && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(
      () => controller.abort(),
      options?.timeoutMs ?? ENV.DEFAULT_REQUEST_TIMEOUT_MS
    );

    if (options?.signal) {
      options.signal.addEventListener("abort", () => controller.abort(), { once: true });
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({ error: response.statusText }));
        const message =
          typeof errorBody?.error === "string" && errorBody.error
            ? errorBody.error
            : `HTTP ${response.status}`;
        throw new ApiError(message, response.status, false);
      }

      if (response.status === 204) {
        return undefined as TResponse;
      }
      return (await response.json()) as TResponse;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        error instanceof Error ? error.message : "Network request failed",
        0,
        true
      );
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

export function createHttpClient(baseUrl: string): HttpClient {
  return new HttpClient(baseUrl);
}

export const httpClient = createHttpClient(ENV.API_BASE_URL);

export async function withOfflineFallback<T>(
  request: () => Promise<T>,
  fallback: () => T
): Promise<{ data: T; offline: boolean }> {
  try {
    const data = await request();
    return { data, offline: false };
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    return { data: fallback(), offline: true };
  }
}
