import { NextResponse, type NextRequest } from "next/server";
import { AuthRepositoryError, signup } from "@/features/auth/auth-repository";
import { validateSignupEmail } from "@/domain/auth";

function allowedMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return (!origin || origin === request.nextUrl.origin) && request.headers.get("x-estm-csrf") === "1";
}

export async function POST(request: NextRequest) {
  if (!allowedMutation(request)) {
    return NextResponse.json({ error: { code: "cross_site", message: "Requête refusée." } }, { status: 403 });
  }
  const body = await request.json().catch(() => null) as { email?: unknown } | null;
  if (!body || typeof body.email !== "string") {
    return NextResponse.json({ error: { code: "invalid", fieldErrors: { email: ["Saisissez une adresse email valide."] } } }, { status: 422 });
  }
  const fieldErrors = validateSignupEmail(body.email);
  if (Object.keys(fieldErrors).length) {
    return NextResponse.json({ error: { code: "invalid", fieldErrors } }, { status: 422 });
  }
  try {
    const accepted = await signup(body.email.trim());
    return NextResponse.json(accepted, { status: 202 });
  } catch (error) {
    if (error instanceof AuthRepositoryError) {
      const status = error.code === "invalid" ? 422 :
        error.code === "rate-limited" ? 429 :
        error.code === "bad-gateway" ? 502 :
        error.code === "service-unavailable" ? 503 :
        error.code === "network" ? 502 : 500;
      return NextResponse.json(
        { error: { code: error.code, fieldErrors: error.fieldErrors, message: "La demande ne peut pas être confirmée." } },
        { status, headers: error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : undefined },
      );
    }
    return NextResponse.json({ error: { code: "internal-server-error", message: "Erreur du service." } }, { status: 500 });
  }
}
