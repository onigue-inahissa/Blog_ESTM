"use client";

import Link from "next/link";
import styles from "./error.module.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message = "Impossible de joindre l’API publique.";
  return (
    <main className={styles.page}>
      <h1>Impossible de charger les sujets</h1>
      <p role="alert">{message}</p>
      <button type="button" onClick={reset}>Réessayer</button>
      <p><Link href="/">Revenir à l’accueil</Link></p>
    </main>
  );
}
