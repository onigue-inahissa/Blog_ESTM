"use client";

import Link from "next/link";
import styles from "./error.module.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message =
    error.message.includes("limite")
      ? "Trop de demandes. Veuillez réessayer plus tard."
      : error.message.includes("paramètre")
        ? "Le paramètre demandé est invalide."
        : error.message.includes("erreur interne")
          ? "Le service public rencontre une erreur interne."
          : error.message.includes("passerelle")
            ? "Le service public est momentanément inaccessible."
            : error.message.includes("indisponible")
              ? "Le service public est momentanément indisponible."
              : "Impossible de joindre l’API publique.";
  return (
    <main className={styles.page}>
      <h1>Impossible de charger les sujets</h1>
      <p role="alert">{message}</p>
      <button type="button" onClick={reset}>Réessayer</button>
      <p><Link href="/">Revenir à l’accueil</Link></p>
    </main>
  );
}
