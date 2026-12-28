import { NextResponse } from "next/server";
import { createMediaRepository, MediaRepositoryError } from "@/features/media/media-repository";

export async function GET() {
  const repository = createMediaRepository(process.env.ESTM_BLOG_API_URL ?? "");
  try {
    const policy = await repository.getPolicy();
    return NextResponse.json(policy);
  } catch (error) {
    if (error instanceof MediaRepositoryError) {
      const statuses = {
        network: 502,
        "payload-too-large": 413,
        "unsupported-media": 415,
        invalid: 422,
        "rate-limited": 429,
        unavailable: 503,
      } as const;
      return NextResponse.json({
        error: { code: error.code, message: "La politique des médias est indisponible." },
      }, { status: statuses[error.code] });
    }
    return NextResponse.json({
      error: { code: "unavailable", message: "La politique des médias est indisponible." },
    }, { status: 503 });
  }
}
