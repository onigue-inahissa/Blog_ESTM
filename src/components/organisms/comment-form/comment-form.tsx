"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { OperationKeyManager } from "@/features/participation/operation-key";
import styles from "./comment-form.module.css";

type Props = { topicId: string; authenticated: boolean };
type Status = "idle" | "submitting" | "error";

export function CommentForm({ topicId, authenticated }: Props) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [bodyError, setBodyError] = useState("");
  const keys = useRef(new OperationKeyManager());
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!authenticated) {
      router.push(`/login?next=${encodeURIComponent(`/topics/${topicId}`)}`);
      return;
    }
    if (!body.trim()) {
      setBodyError("Saisissez votre commentaire.");
      requestAnimationFrame(() => document.getElementById("comment-body")?.focus());
      return;
    }

    submitting.current = true;
    setStatus("submitting");
    setError("");
    setBodyError("");
    const payload = { body: body.trim() };
    const key = keys.current.keyFor(payload);
    try {
      const response = await fetch(`/api/topics/${encodeURIComponent(topicId)}/comments`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-ESTM-CSRF": "1",
          "Idempotency-Key": key,
        },
        body: JSON.stringify(payload),
      });
      if (response.status === 201) {
        const comment = await response.json() as { id?: number; topic_id?: number };
        if (typeof comment.id !== "number" ||
            (typeof comment.topic_id === "number" && comment.topic_id !== Number(topicId))) {
          throw new Error("missing-confirmed-comment");
        }
        setBody("");
        keys.current.reset();
        setStatus("idle");
        router.refresh();
        return;
      }
      const result = await response.json().catch(() => null) as {
        error?: { code?: string; fieldErrors?: Record<string, string[]> };
      } | null;
      const fieldMessage = result?.error?.fieldErrors?.body?.[0];
      setBodyError(fieldMessage ?? "");
      if (response.status === 409) setError("Cette opération est déjà liée à un contenu différent. Commencez un nouveau brouillon.");
      else if (response.status === 401) setError("Reconnectez-vous pour publier.");
      else if (response.status === 403) setError("Le commentaire est actuellement refusé.");
      else if (response.status === 404) setError("Le sujet n’est plus disponible.");
      else if (response.status === 422) setError("Corrigez le commentaire puis réessayez.");
      else if (response.status === 429) setError("Nouvelle tentative temporairement limitée.");
      else if (response.status >= 500) setError("Le service est momentanément indisponible. Votre texte est conservé.");
      else setError("Le commentaire n’a pas pu être confirmé. Votre texte est conservé.");
      setStatus("error");
    } catch {
      setError("Impossible de joindre le service. Votre texte est conservé.");
      setStatus("error");
    } finally {
      submitting.current = false;
    }
  }

  function newDraft() {
    keys.current.reset();
    setBody("");
    setBodyError("");
    setError("");
    setStatus("idle");
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      <div className={styles.field}>
        <label htmlFor="comment-body">Ajouter un commentaire</label>
        <textarea id="comment-body" value={body} onChange={(event) => setBody(event.target.value)}
          aria-invalid={bodyError ? "true" : "false"}
          aria-describedby={bodyError ? "comment-body-error" : undefined} />
        {bodyError ? <p id="comment-body-error" className={styles.error}>{bodyError}</p> : null}
      </div>
      <button className={styles.submit} type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Commentaire en cours…" : "Publier le commentaire"}
      </button>
      {status === "error" ? <button type="button" className={styles.secondary} onClick={newDraft}>Nouveau brouillon</button> : null}
    </form>
  );
}
