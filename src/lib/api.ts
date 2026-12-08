
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Thrown when the admin closes the "enter your code again" dialog.
export class StepUpCancelled extends Error {
  constructor() {
    super("Cancelled");
  }
}

export type Params = Record<string, string | number | boolean | null | undefined>;

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Params; // becomes ?page=1&limit=20
  idempotencyKey?: string; // for actions that must never run twice
  token?: string; // use this token instead of the stored one (step-up)
}

// The access token lives only in this variable, never in localStorage.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

// Called when the session cannot be renewed, so the app can go to /login.
let authLostHandler: (() => void) | null = null;

export function setAuthLostHandler(handler: (() => void) | null) {
  authLostHandler = handler;
}

// A fresh random id for one user action (used as the Idempotency-Key).
export function newKey() {
  return crypto.randomUUID();
}

function buildUrl(path: string, params?: Params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const qs = query.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

// Ask the backend for a new access token using the refresh cookie.
// Callers that ask at the same moment share one request, because the
// cookie changes every time it is used.
let refreshing: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken: string };
        accessToken = data.accessToken;
        return data.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

function send(path: string, opts: Options, token: string | null) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  return fetch(buildUrl(path, opts.params), {
    method: opts.method ?? "GET",
    headers,
    credentials: "include", // sends the refresh cookie
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  let res = await send(path, opts, opts.token ?? accessToken);
  // Expired access token? Renew it once and repeat the request.
  if (res.status === 401 && !opts.token && accessToken) {
    const fresh = await refreshAccessToken();
    if (fresh) {
      res = await send(path, opts, fresh);
    } else {
      accessToken = null;
      authLostHandler?.();
    }
  }
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const message = (data as { message?: string } | null)?.message ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}