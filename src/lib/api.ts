import type { User } from "@/types";

/**
 * In dev this stays "/api" and Vite proxies it to the Nest API, so the browser
 * only ever sees one origin — no CORS preflight, and the session cookie is a
 * plain host-only cookie. VITE_API_URL is the escape hatch for pointing at a
 * remote API.
 */
const BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Authorization data, kept off the `User` object. */
export interface AuthContext {
  username: string;
  company: string;
  group: string;
}

export interface AuthResult {
  user: User;
  auth: AuthContext;
}

interface ErrorBody {
  message?: string | string[];
}

function readMessage(body: ErrorBody | null, status: number): string {
  const raw = body?.message;
  if (Array.isArray(raw) && raw.length > 0) return raw[0];
  if (typeof raw === "string" && raw.length > 0) return raw;

  // 503 means the company's database is unreachable — surfacing it as a
  // generic failure would look identical to a wrong password.
  if (status === 503) return "That company's database is not reachable right now.";
  if (status === 0) return "Cannot reach the server. Is the API running?";
  return "Something went wrong. Please try again.";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${BASE}${path}`, {
      // The session cookie is httpOnly, so it must travel automatically.
      credentials: "include",
      headers:
        init.body === undefined ? undefined : { "Content-Type": "application/json" },
      ...init,
    });
  } catch {
    throw new ApiError(0, readMessage(null, 0));
  }

  if (response.status === 204) return undefined as T;

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? ((await response.json()) as unknown) : null;

  if (!response.ok) {
    throw new ApiError(response.status, readMessage(body as ErrorBody | null, response.status));
  }

  return body as T;
}

export const authApi = {
  companies: () => request<{ companies: string[]; default: string }>("/auth/companies"),

  login: (company: string, username: string, password: string) =>
    request<AuthResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ company, username, password }),
    }),

  me: () => request<AuthResult>("/auth/me"),

  logout: () => request<void>("/auth/logout", { method: "POST" }),
};
