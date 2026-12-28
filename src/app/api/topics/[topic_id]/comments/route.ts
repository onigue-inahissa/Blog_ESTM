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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ topic_id: string }> },
) {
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
    body?: unknown; parent_id?: unknown;
  } | null;
  if (!body || typeof body.body !== "string") {
    return NextResponse.json({ error: { code: "invalid", message: "Saisie invalide." } }, { status: 422 });
  }
  if (body.parent_id !== undefined && body.parent_id !== null && typeof body.parent_id !== "number") {
    return NextResponse.json({ error: { code: "invalid", message: "Parent invalide." } }, { status: 422 });
  }
  const { topic_id } = await context.params;
  const repository = createParticipationRepository(process.env.ESTM_BLOG_API_URL ?? "");
  try {
    const comment = await repository.createComment(topic_id, bearer, key, {
      body: body.body,
      ...(body.parent_id === undefined ? {} : { parent_id: body.parent_id as number | null }),
    });
    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    if (error instanceof ParticipationRepositoryError) {
      const statuses = {
        unauthorized: 401, forbidden: 403, "not-found": 404, conflict: 409,
        invalid: 422, "rate-limited": 429, "internal-server-error": 500,
        "bad-gateway": 502, "service-unavailable": 503, network: 502,
      } as const;
      return NextResponse.json({
        error: { code: error.code, fieldErrors: error.fieldErrors, message: "Le commentaire n’a pas pu être confirmé." },
      }, { status: statuses[error.code] });
    }
    return NextResponse.json({ error: { code: "internal-server-error", message: "Erreur du service." } }, { status: 500 });
  }
}
