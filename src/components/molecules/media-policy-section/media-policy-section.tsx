"use client";

import { useEffect, useState } from "react";
import type { MediaPolicy } from "@/features/media/media-types";
import styles from "./media-policy-section.module.css";

type PolicyStatus = "loading" | "ready" | "error";

function mib(bytes: number) {
  return `${bytes / 1024 / 1024} MiB`;
}

function million(value: number) {
  return `${value / 1000000}M`;
}

export function MediaPolicySection() {
  const [status, setStatus] = useState<PolicyStatus>("loading");
  const [policy, setPolicy] = useState<MediaPolicy | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/media/policy", {
          credentials: "same-origin",
          headers: { accept: "application/json" },
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null) as MediaPolicy | null;
        if (!response.ok || !data) {
          if (!controller.signal.aborted) setStatus("error");
          return;
        }
        if (!controller.signal.aborted) {
          setPolicy(data);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  return (
    <section className={styles.section} aria-labelledby="media-policy-title">
      <h2 id="media-policy-title">Médias</h2>
      {status === "loading" ? <p role="status">Chargement de la politique des médias…</p> : null}
      {status === "error" ? <p role="alert">La politique des médias est momentanément indisponible.</p> : null}
      {status === "ready" && policy ? (
        <>
          {policy.status === "not_implemented" ? (
            <div className={styles.unavailable} role="status" aria-live="polite">
              <strong>Téléversement pas encore disponible</strong>
            </div>
          ) : (
            <p className={styles.unavailable} role="status">
              <strong>Sélection de média non disponible</strong>
            </p>
          )}
          <dl className={styles.limits}>
            <dt>Formats image</dt>
            <dd>{policy.imageInputFormats.join(", ")}</dd>
            <dt>Taille maximale image</dt>
            <dd>{mib(policy.imageMaxBytes)}</dd>
            <dt>Pixels maximaux image</dt>
            <dd>{million(policy.imageMaxPixels)} pixels</dd>
            <dt>Formats vidéo</dt>
            <dd>{policy.videoInputFormats.join(", ")}</dd>
            <dt>Taille maximale vidéo</dt>
            <dd>{mib(policy.videoMaxBytes)}</dd>
            <dt>Durées vidéo</dt>
            <dd>{policy.videoSourceMaxSeconds} s source · {policy.videoFinalClipSeconds} s clip final</dd>
          </dl>
          <p className={styles.explanation}>
            {policy.status === "not_implemented"
              ? "Le téléversement est désactivé jusqu’à l’existence d’un endpoint API sécurisé. Aucun fichier ne peut être choisi ni envoyé."
              : "La politique est disponible, mais le téléversement reste désactivé jusqu’au raccordement d’un endpoint API sécurisé. Aucun fichier ne peut être choisi ni envoyé."}
          </p>
        </>
      ) : null}
    </section>
  );
}
