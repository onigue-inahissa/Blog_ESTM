import { NextResponse, type NextRequest } from "next/server";
import { login, me, AuthRepositoryError } from "@/features/auth/auth-repository";

function allowedMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return false;
  if (request.headers.get("x-estm-csrf") !== "1") return false;
  return true;
}

export async function POST(request: NextRequest) {
  if (!allowedMutation(request)) {
    return NextResponse.json({ error: { code: "cross_site", message: "Requête refusée." } }, { status: 403 });
  }
  const body = await request.json() as { email?: unknown; password?: unknown };
  if (typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: { code: "invalid", message: "Saisie invalide." } }, { status: 422 });
  }
  try {
    const session = await login(body.email, body.password);
    const user = await me(session.credential);
    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set("estm_session", session.credential, {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: session.expiresIn,
    });
    return response;
  } catch (error) {
    const code = error instanceof AuthRepositoryError ? error.code : "internal-server-error";
    const status = code === "unauthorized" ? 401 : code === "invalid" ? 422 :
      code === "forbidden" ? 403 :
      code === "internal-server-error" ? 500 :
      code === "rate-limited" ? 429 : code === "bad-gateway" ? 502 :
      code === "service-unavailable" ? 503 : code === "network" ? 502 : 500;
    const headers = code === "rate-limited" && error instanceof AuthRepositoryError && error.retryAfterSeconds
      ? { "Retry-After": String(error.retryAfterSeconds) }
      : undefined;
    return NextResponse.json(
      { error: { code, message: "La connexion n’a pas pu être effectuée." } },
      { status, headers },
    );
  }
}
