import { cookies } from "next/headers";
import { me, AuthRepositoryError } from "@/features/auth/auth-repository";
import type { PublicUser } from "@/domain/auth";
import { AccountNavigation } from "./account-navigation";

export async function AccountSession() {
  let user: PublicUser | null = null;
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (bearer) {
    try {
      user = await me(bearer);
    } catch (error) {
      user = null;
      if (error instanceof AuthRepositoryError && error.code === "unauthorized") {
        try {
          cookieStore.delete("estm_session");
        } catch {
          // La mutation du cookie est garantie par /api/auth/me pour le contexte HTTP.
        }
      }
    }
  }
  return <AccountNavigation user={user} />;
}
