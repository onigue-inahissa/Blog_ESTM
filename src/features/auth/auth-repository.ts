import type { AuthSession, PublicUser } from "@/domain/auth";

export type AuthRepositoryErrorCode =
  | "unauthorized"
  | "forbidden"
  | "invalid"
  | "invalid-code"
  | "rate-limited"
  | "internal-server-error"
  | "bad-gateway"
  | "service-unavailable"
  | "network";

export class AuthRepositoryError extends Error {
  constructor(
    public readonly code: AuthRepositoryErrorCode,
    public readonly retryAfterSeconds?: number,
    public readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(code);
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function mapStatus(status: number): AuthRepositoryErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 422) return "invalid";
  if (status === 429) return "rate-limited";
  if (status === 500) return "internal-server-error";
  if (status === 502) return "bad-gateway";
  if (status === 503) return "service-unavailable";
  return "internal-server-error";
}

function mapFieldErrors(body: unknown): Record<string, string[]> {
  if (!body || typeof body !== "object") return {};
  const record = body as { error?: { fieldErrors?: Record<string, string[]>; details?: unknown }; detail?: unknown };
  if (record.error?.fieldErrors) return record.error.fieldErrors;
  const details = Array.isArray(record.detail)
    ? record.detail
    : record.error?.details && Array.isArray(record.error.details)
      ? record.error.details
      : [];
  const result: Record<string, string[]> = {};
  for (const item of details) {
    if (!item || typeof item !== "object") continue;
    const detail = item as { loc?: unknown[]; msg?: unknown; message?: unknown };
    if (!Array.isArray(detail.loc) || typeof (detail.msg ?? detail.message) !== "string") continue;
    const field = detail.loc.find((part): part is string =>
      typeof part === "string" && part !== "body" && part !== "query",
    );
    if (!field) continue;
    const message = String(detail.msg ?? detail.message);
    result[field] = [...(result[field] ?? []), message];
  }
  return result;
}

function apiUrl(path: string): string {
  const base = process.env.ESTM_BLOG_API_URL;
  if (!base) throw new AuthRepositoryError("service-unavailable");
  return `${base.replace(/\/$/, "")}${path}`;
}

export async function login(email: string, credential: string): Promise<AuthSession> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/v1/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: credential }),
      cache: "no-store",
    });
  } catch {
    throw new AuthRepositoryError("network");
  }
  if (!response.ok) {
    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const parsedHeader = retryHeader ? Number(retryHeader) : NaN;
      const retryAfterSeconds = Number.isFinite(parsedHeader) && parsedHeader > 0
        ? Math.ceil(parsedHeader)
        : 60;
      throw new AuthRepositoryError("rate-limited", retryAfterSeconds);
    }
    throw new AuthRepositoryError(mapStatus(response.status));
  }
  const body = await readJson(response) as { access_token?: string; expires_in?: number };
  if (!body.access_token || typeof body.expires_in !== "number") {
    throw new AuthRepositoryError("internal-server-error");
  }
  return { credential: body.access_token, expiresIn: body.expires_in };
}

export async function me(bearer: string): Promise<PublicUser> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/v1/auth/me"), {
      headers: { Authorization: `Bearer ${bearer}` },
      cache: "no-store",
    });
  } catch {
    throw new AuthRepositoryError("network");
  }
  if (!response.ok) throw new AuthRepositoryError(mapStatus(response.status));
  const body = await readJson(response) as {
    id?: number;
    email?: string;
    display_name?: string;
    role?: PublicUser["role"];
  };
  if (typeof body.id !== "number" || typeof body.email !== "string" ||
      typeof body.display_name !== "string" || !body.role) {
    throw new AuthRepositoryError("internal-server-error");
  }
  return { id: body.id, email: body.email, displayName: body.display_name, role: body.role };
}

export async function logout(bearer: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/v1/auth/logout"), {
      method: "POST",
      headers: { Authorization: `Bearer ${bearer}` },
      cache: "no-store",
    });
  } catch {
    throw new AuthRepositoryError("network");
  }
  if (!response.ok && response.status !== 401) {
    throw new AuthRepositoryError(mapStatus(response.status));
  }
}

export type SignupAccepted = { message: string };
export type SignupConfirmed = { role: "member" };

export async function signup(email: string): Promise<SignupAccepted> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/v1/auth/signup"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      cache: "no-store",
    });
  } catch {
    throw new AuthRepositoryError("network");
  }
  const body = await readJson(response);
  if (!response.ok) {
    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const parsedHeader = retryHeader ? Number(retryHeader) : NaN;
      throw new AuthRepositoryError("rate-limited", Number.isFinite(parsedHeader) && parsedHeader > 0 ? Math.ceil(parsedHeader) : 60);
    }
    throw new AuthRepositoryError(mapStatus(response.status), undefined, mapFieldErrors(body));
  }
  const accepted = body as { message?: string };
  return { message: accepted.message || "Si cette adresse est disponible, un code vous sera envoyé." };
}

export async function signupConfirm(
  email: string,
  code: string,
  displayName: string,
  password: string,
): Promise<SignupConfirmed> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/v1/auth/signup/confirm"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code, display_name: displayName, password }),
      cache: "no-store",
    });
  } catch {
    throw new AuthRepositoryError("network");
  }
  const body = await readJson(response);
  if (!response.ok) {
    if (response.status === 400) throw new AuthRepositoryError("invalid-code");
    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const parsedHeader = retryHeader ? Number(retryHeader) : NaN;
      throw new AuthRepositoryError("rate-limited", Number.isFinite(parsedHeader) && parsedHeader > 0 ? Math.ceil(parsedHeader) : 60);
    }
    throw new AuthRepositoryError(mapStatus(response.status), undefined, mapFieldErrors(body));
  }
  const confirmed = body as { role?: unknown };
  if (confirmed.role !== "member") throw new AuthRepositoryError("internal-server-error");
  return { role: "member" };
}
