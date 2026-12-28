import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createParticipationRepository,
  ParticipationRepositoryError,
} from "@/features/participation/participation-repository";

function allowedMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return false;
  return request.headers.get("x-estm-csrf") === "1";
}

function statusFor(code: ParticipationRepositoryError["code"]): number {
  const statuses = {
    unauthorized: 401,
    forbidden: 403,
    "not-found": 404,
    conflict: 409,
    invalid: 422,
    "rate-limited": 429,
    "internal-server-error": 500,
    "bad-gateway": 502,
    "service-unavailable": 503,
    network: 502,
  } as const;
  return statuses[code];
}

export async function POST(request: NextRequest) {
  if (!allowedMutation(request)) {
    return NextResponse.json({ error: { code: "cross_site", message: "Requête refusée." } }, { status: 403 });
  }
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (!bearer) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Reconnectez-vous." } }, { status: 401 });
  }
  const key = request.headers.get("idempotency-key");
  if (!key) {
    return NextResponse.json({ error: { code: "invalid", message: "Clé d’opération manquante." } }, { status: 422 });
  }
  const body = await request.json().catch(() => null) as {
    title?: unknown; body?: unknown; category_id?: unknown;
  } | null;
  if (!body || typeof body.title !== "string" || typeof body.body !== "string" ||
      typeof body.category_id !== "number") {
    return NextResponse.json({ error: { code: "invalid", message: "Saisie invalide." } }, { status: 422 });
  }

  const repository = createParticipationRepository(process.env.ESTM_BLOG_API_URL ?? "");
  try {
    const topic = await repository.createTopic(bearer, key, {
      title: body.title,
      body: body.body,
      category_id: body.category_id,
    });
    return NextResponse.json(topic, { status: 201 });
  } catch (error) {
    if (error instanceof ParticipationRepositoryError) {
      return NextResponse.json({
        error: {
          code: error.code,
          fieldErrors: error.fieldErrors,
          message: "La création n’a pas pu être confirmée.",
        },
      }, { status: statusFor(error.code) });
    }
    return NextResponse.json({ error: { code: "internal-server-error", message: "Erreur du service." } }, { status: 500 });
  }
}
