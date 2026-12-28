import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { logout, AuthRepositoryError } from "@/features/auth/auth-repository";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if ((origin && origin !== request.nextUrl.origin) || request.headers.get("x-estm-csrf") !== "1") {
    return NextResponse.json({ error: { code: "cross_site", message: "Requête refusée." } }, { status: 403 });
  }
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (bearer) {
    try {
      await logout(bearer);
    } catch (error) {
      const code = error instanceof AuthRepositoryError ? error.code : "internal-server-error";
      const status = code === "forbidden" ? 403 :
        code === "bad-gateway" || code === "network" ? 502 :
        code === "service-unavailable" ? 503 :
        code === "unauthorized" ? 401 :
        500;
      if (code !== "unauthorized") {
        return NextResponse.json(
          { error: { code, message: "La déconnexion n’a pas pu être confirmée." } },
          { status },
        );
      }
    }
  }
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set("estm_session", "", {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
