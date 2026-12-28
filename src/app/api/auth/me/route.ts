import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { me, AuthRepositoryError } from "@/features/auth/auth-repository";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (!bearer) return NextResponse.json({ user: null }, { status: 200 });
  try {
    const user = await me(bearer);
    return NextResponse.json({ user }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AuthRepositoryError && error.code === "unauthorized") {
      const response = NextResponse.json({ user: null }, { status: 401 });
      response.cookies.set("estm_session", "", { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: 0 });
      return response;
    }
    const code = error instanceof AuthRepositoryError ? error.code : "internal-server-error";
    const status = code === "forbidden" ? 403 :
      code === "bad-gateway" || code === "network" ? 502 :
      code === "service-unavailable" ? 503 :
      code === "internal-server-error" ? 500 : 500;
    return NextResponse.json(
      { error: { code, message: "Le compte courant n’a pas pu être vérifié." } },
      { status },
    );
  }
}
