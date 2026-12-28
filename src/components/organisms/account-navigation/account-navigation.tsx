"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@/domain/auth";

export function AccountNavigation({ user }: { user: PublicUser | null }) {
  const router = useRouter();
  const [logoutStatus, setLogoutStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [logoutError, setLogoutError] = useState("");

  async function logout() {
    if (logoutStatus === "submitting") return;
    setLogoutStatus("submitting");
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "X-ESTM-CSRF": "1" },
      });
      if (response.ok) {
        router.push("/");
        return;
      }
      const body = await response.json().catch(() => null) as { error?: { code?: string } } | null;
      const code = body?.error?.code;
      if (response.status === 403) setLogoutError("La déconnexion a été refusée. Votre session reste active.");
      else if (response.status === 500) setLogoutError("La déconnexion n’a pas pu être confirmée. Réessayez.");
      else if (response.status === 502) setLogoutError("Le service est momentanément indisponible. Votre session reste active.");
      else if (response.status === 503) setLogoutError("Le service est momentanément indisponible. Votre session reste active.");
      else setLogoutError(code === "network"
        ? "Impossible de joindre le service. Votre session reste active."
        : "La déconnexion n’a pas pu être confirmée.");
      setLogoutStatus("error");
    } catch {
      setLogoutError("Impossible de joindre le service. Votre session reste active.");
      setLogoutStatus("error");
    }
  }
  if (!user) return (
    <div>
      <a href="/login">Se connecter</a>
      <span aria-hidden="true"> · </span>
      <a href="/signup">S’inscrire</a>
    </div>
  );
  return (
    <div>
      <span aria-label="Compte courant">{user.displayName}</span>
      {logoutError ? <p role="alert">{logoutError}</p> : null}
      <button type="button" onClick={logout} disabled={logoutStatus === "submitting"}>
        {logoutStatus === "submitting" ? "Déconnexion en cours…" : "Se déconnecter"}
      </button>
    </div>
  );
}
