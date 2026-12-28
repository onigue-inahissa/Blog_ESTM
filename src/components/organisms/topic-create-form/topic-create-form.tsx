"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/domain/blog";
import { OperationKeyManager } from "@/features/participation/operation-key";
import { MediaPolicySection } from "@/components/molecules/media-policy-section/media-policy-section";
import styles from "./topic-create-form.module.css";

type Props = { categories: Category[] };
type Status = "idle" | "submitting" | "success" | "error";

export function TopicCreateForm({ categories }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const keys = useRef(new OperationKeyManager());
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const titleError = title.trim() ? "" : "Saisissez un titre.";
    const bodyError = body.trim() ? "" : "Saisissez le contenu.";
    const categoryError = categoryId ? "" : "Choisissez une catégorie.";
    setFieldErrors({
      ...(titleError ? { title: [titleError] } : {}),
      ...(bodyError ? { body: [bodyError] } : {}),
      ...(categoryError ? { category_id: [categoryError] } : {}),
    });
    if (titleError || bodyError || categoryError) {
      requestAnimationFrame(() => document.getElementById(
        titleError ? "topic-title" : bodyError ? "topic-body" : "topic-category",
      )?.focus());
      return;
    }

    submitting.current = true;
    setStatus("submitting");
    setError("");
    const payload = { title: title.trim(), body: body.trim(), category_id: Number(categoryId) };
    const key = keys.current.keyFor(payload);
    try {
      const response = await fetch("/api/topics", {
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
        const topic = await response.json() as { id?: number };
        if (typeof topic.id !== "number") throw new Error("missing-topic-id");
        setStatus("success");
        setError("");
        keys.current.reset();
        setTitle("");
        setBody("");
        setCategoryId(categories[0]?.id ?? "");
        setFieldErrors({});
        router.push(`/topics/${topic.id}`);
        router.refresh();
        return;
      }
      const result = await response.json().catch(() => null) as {
        error?: { code?: string; fieldErrors?: Record<string, string[]> };
      } | null;
      const code = result?.error?.code;
      setFieldErrors(result?.error?.fieldErrors ?? {});
      if (response.status === 409) setError("Cette opération est déjà liée à un contenu différent. Commencez un nouveau brouillon.");
      else if (response.status === 401) setError("Reconnectez-vous pour publier.");
      else if (response.status === 403) setError("La création est actuellement refusée.");
      else if (response.status === 404) setError("La catégorie ou le sujet n’est plus disponible.");
      else if (response.status === 422) setError("Corrigez les champs indiqués puis réessayez.");
      else if (response.status === 429) setError("Nouvelle tentative temporairement limitée.");
      else if (response.status >= 500 || code === "network") setError("Le service est momentanément indisponible. Votre texte est conservé.");
      else setError("La création n’a pas pu être confirmée. Votre texte est conservé.");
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
    setTitle("");
    setBody("");
    setCategoryId(categories[0]?.id ?? "");
    setFieldErrors({});
    setError("");
    setStatus("idle");
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      {status === "success" ? <p role="status">Sujet confirmé. Redirection…</p> : null}
      <div className={styles.field}>
        <label htmlFor="topic-title">Titre</label>
        <input id="topic-title" value={title} onChange={(event) => setTitle(event.target.value)}
          aria-invalid={fieldErrors.title ? "true" : "false"}
          aria-describedby={fieldErrors.title ? "topic-title-error" : undefined} />
        {fieldErrors.title ? <p id="topic-title-error" className={styles.error}>{fieldErrors.title[0]}</p> : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="topic-body">Contenu</label>
        <textarea id="topic-body" value={body} onChange={(event) => setBody(event.target.value)}
          aria-invalid={fieldErrors.body ? "true" : "false"}
          aria-describedby={fieldErrors.body ? "topic-body-error" : undefined} />
        {fieldErrors.body ? <p id="topic-body-error" className={styles.error}>{fieldErrors.body[0]}</p> : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="topic-category">Catégorie</label>
        <select id="topic-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}
          aria-invalid={fieldErrors.category_id ? "true" : "false"}
          aria-describedby={fieldErrors.category_id ? "topic-category-error" : undefined}>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        {fieldErrors.category_id ? <p id="topic-category-error" className={styles.error}>{fieldErrors.category_id[0]}</p> : null}
      </div>
      <MediaPolicySection />
      <button className={styles.submit} type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Publication en cours…" : "Publier le sujet"}
      </button>
      {status === "error" ? <button type="button" className={styles.secondary} onClick={newDraft}>Nouveau brouillon</button> : null}
    </form>
  );
}
