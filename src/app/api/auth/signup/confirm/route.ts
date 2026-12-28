import { NextResponse, type NextRequest } from "next/server";
import { AuthRepositoryError, signupConfirm } from "@/features/auth/auth-repository";
import { validateSignupConfirmation } from "@/domain/auth";

function allowedMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return (!origin || origin === request.nextUrl.origin) && request.headers.get("x-estm-csrf") === "1";
}

export async function POST(request: NextRequest) {
  if (!allowedMutation(request)) {
    return NextResponse.json({ error: { code: "cross_site", message: "Requête refusée." } }, { status: 403 });
  }
  const body = await request.json().catch(() => null) as {
    email?: unknown; code?: unknown; display_name?: unknown; password?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: { code: "invalid", fieldErrors: { general: ["Saisie invalide."] } } }, { status: 422 });
  }
  const fieldErrors: Record<string, string[]> = {};
  if (typeof body.email !== "string") fieldErrors.email = ["Saisissez une adresse email valide."];
  if (typeof body.code !== "string") fieldErrors.code = ["Saisissez le code reçu."];
  if (typeof body.display_name !== "string") fieldErrors.display_name = ["Saisissez votre nom affiché."];
  if (typeof body.password !== "string") fieldErrors.password = ["Saisissez un mot de passe."];
  if (Object.keys(fieldErrors).length) {
    return NextResponse.json({ error: { code: "invalid", fieldErrors } }, { status: 422 });
  }
  const email = body.email;
  const code = body.code;
  const displayName = body.display_name;
  const password = body.password;
  if (typeof email !== "string" || typeof code !== "string" ||
      typeof displayName !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: { code: "invalid", fieldErrors: { general: ["Saisie invalide."] } } }, { status: 422 });
  }
  const validErrors = validateSignupConfirmation({
    email,
    code,
    displayName,
    password,
  });
  if (Object.keys(validErrors).length) {
    return NextResponse.json({ error: { code: "invalid", fieldErrors: validErrors } }, { status: 422 });
  }
  try {
    const confirmed = await signupConfirm(email.trim(), code, displayName, password);
    return NextResponse.json(confirmed, { status: 201 });
  } catch (error) {
    if (error instanceof AuthRepositoryError) {
      const status = error.code === "invalid-code" ? 400 :
        error.code === "invalid" ? 422 :
        error.code === "rate-limited" ? 429 :
        error.code === "bad-gateway" ? 502 :
        error.code === "service-unavailable" ? 503 :
        error.code === "network" ? 502 : 500;
      return NextResponse.json(
        { error: { code: error.code, fieldErrors: error.fieldErrors, message: "La confirmation n’a pas pu être effectuée." } },
        { status, headers: error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : undefined },
      );
    }
    return NextResponse.json({ error: { code: "internal-server-error", message: "Erreur du service." } }, { status: 500 });
  }
}
