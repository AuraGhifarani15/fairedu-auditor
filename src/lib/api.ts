import type { ApiErrorDetail } from "../types/api";
import { emitActivityChanged } from "./notifications";

export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
)
  .trim()
  .replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "fairedu_access_token";
const STATIC_CACHE_PATHS = new Set(["/api/v1/schema"]);
const getResponseCache = new Map<string, unknown>();

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    getResponseCache.clear();
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: ApiErrorDetail[];

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type VoidCallback = () => void;
let unauthorizedHandler: VoidCallback | null = null;
let forcePasswordHandler: VoidCallback | null = null;

export function registerAuthHandlers(handlers: {
  onUnauthorized?: VoidCallback;
  onForcePasswordChange?: VoidCallback;
}): void {
  unauthorizedHandler = handlers.onUnauthorized || null;
  forcePasswordHandler = handlers.onForcePasswordChange || null;
}

function parseErrorBody(status: number, data: unknown): ApiError {
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") {
      return new ApiError(detail, status);
    }
    if (Array.isArray(detail)) {
      const items = detail as ApiErrorDetail[];
      const messages = items.map((item) => {
        if (item.field && item.message) {
          return `${item.field}: ${item.message}`;
        }
        if (item.loc && item.msg) {
          return `${item.loc.join(".")}: ${item.msg}`;
        }
        return item.message || item.msg || "Input tidak valid.";
      });
      return new ApiError(messages.join(" | "), status, items[0]?.code, items);
    }
    if (detail && typeof detail === "object") {
      const obj = detail as { code?: string; message?: string };
      return new ApiError(
        obj.message || "Terjadi kesalahan permintaan.",
        status,
        obj.code,
      );
    }
  }
  return new ApiError(`Permintaan gagal dengan status HTTP ${status}.`, status);
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  isFormData?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, auth = true, isFormData = false } = options;
  if (method === "GET" && STATIC_CACHE_PATHS.has(path) && getResponseCache.has(path)) {
    return getResponseCache.get(path) as T;
  }
  const headers: Record<string, string> = {};

  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server API. Jika layanan baru saja aktif, tunggu beberapa detik lalu coba lagi.",
      0,
    );
  }

  if (!response.ok) {
    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }
    const err = parseErrorBody(response.status, parsed);
    if (response.status === 401 && auth && !path.startsWith("/api/v1/auth/login")) {
      unauthorizedHandler?.();
    }
    if (response.status === 403 && err.code === "MUST_CHANGE_PASSWORD") {
      forcePasswordHandler?.();
    }
    throw err;
  }

  if (response.status === 204) {
    if (
      method !== "GET" &&
      !path.startsWith("/api/v1/assess/simulate") &&
      !path.startsWith("/api/v1/auth/login") &&
      !path.startsWith("/api/v1/auth/logout") &&
      !path.startsWith("/api/v1/auth/forgot-password")
    ) {
      emitActivityChanged();
    }
    return undefined as T;
  }
  const json = (await response.json()) as T;
  if (method === "GET" && STATIC_CACHE_PATHS.has(path)) {
    getResponseCache.set(path, json);
  }
  if (
    method !== "GET" &&
    !path.startsWith("/api/v1/assess/simulate") &&
    !path.startsWith("/api/v1/auth/login") &&
    !path.startsWith("/api/v1/auth/logout") &&
    !path.startsWith("/api/v1/auth/forgot-password")
  ) {
    emitActivityChanged();
  }
  return json;
}

export async function apiDownloadFile(
  path: string,
  fallbackFilename: string,
): Promise<void> {
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server API. Jika layanan baru saja aktif, tunggu beberapa detik lalu coba lagi.",
      0,
    );
  }
  if (!response.ok) {
    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }
    throw parseErrorBody(response.status, parsed);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  if (path.startsWith("/api/v1/reports/export")) {
    emitActivityChanged();
  }
}
