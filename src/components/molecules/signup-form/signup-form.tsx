"use client";

import { useState, type FormEvent } from "react";
import styles from "./signup-form.module.css";
import { validateSignupEmail, validateSignupConfirmation } from "@/domain/auth";

type Status = "idle" | "submitting";
type FieldErrors = Record<string, string[]>;

export function getSignupRedirect(status: number, role: unknown): "/login?signup=success" | null {
  return status === 201 && role === "member" ? "/login?signup=success" : null;
}

export function SignupForm() {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function emailValid(value: string): boolean {
    return Object.keys(validateSignupEmail(value)).length === 0;
  }

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    setError("");
    setFieldErrors({});
    if (!emailValid(email)) {
      setFieldErrors({ email: ["Saisissez une adresse email valide."] });
      requestAnimationFrame(() => document.getElementById("signup-email")?.focus());
      return;
    }
    setStatus("submitting");
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const body = await response.json().catch(() => null) as { error?: { code?: string; fieldErrors?: FieldErrors } } | null;
      if (response.status === 202) {
        setStep(2);
        setError("");
      } else if (response.status === 422) {
        setFieldErrors(body?.error?.fieldErrors ?? { email: ["Adresse email invalide."] });
        setError("Vérifiez l’adresse saisie.");
      } else if (response.status === 429) {
        setError("Trop de demandes. Attendez avant de réessayer.");
      } else if (response.status === 502) {
        setError("L’envoi est momentanément indisponible.");
      } else if (response.status === 503) {
        setError("Le service d’inscription est momentanément indisponible.");
      } else if (response.status === 403) {
        setError("La demande a été refusée.");
      } else {
        setError(body?.error?.code === "network"
          ? "Impossible de joindre le service. Vérifiez votre connexion."
          : "Impossible de joindre le service.");
      }
    } catch {
      setError("Impossible de joindre le service. Vérifiez votre connexion.");
    } finally {
      setStatus("idle");
    }
  }

  async function submitConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    setError("");
    const nextErrors = validateSignupConfirmation({
      email,
      code,
      displayName,
      password,
    });
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      const first = nextErrors.code ? "signup-code" : nextErrors.display_name ? "signup-display-name" : "signup-password";
      requestAnimationFrame(() => document.getElementById(first)?.focus());
      return;
    }
    setFieldErrors({});
    setStatus("submitting");
    try {
      const response = await fetch("/api/auth/signup/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), display_name: displayName.trim(), password }),
      });
      const body = await response.json().catch(() => null) as {
        role?: unknown;
        error?: { code?: string; fieldErrors?: FieldErrors };
      } | null;
      const signupRedirect = getSignupRedirect(response.status, body?.role);
      if (signupRedirect) {
        setPassword("");
        window.location.assign(signupRedirect);
        return;
      }
      if (response.status === 400) {
        setPassword("");
        setError("Le code est invalide, expiré ou déjà utilisé.");
      } else if (response.status === 422) {
        setPassword("");
        setFieldErrors(body?.error?.fieldErrors ?? { general: ["Vérifiez les informations saisies."] });
        setError("Vérifiez les informations saisies.");
      } else if (response.status === 429) {
        setPassword("");
        setError("Trop de demandes. Attendez avant de réessayer.");
      } else if (response.status === 502) {
        setError("Le service d’inscription est momentanément indisponible.");
      } else if (response.status === 503) {
        setPassword("");
        setError("Le service d’inscription est momentanément indisponible.");
      } else if (response.status === 403) {
        setError("La confirmation a été refusée.");
      } else if (response.status === 201) {
        setError("La confirmation n’a pas pu être vérifiée.");
      } else {
        setError(body?.error?.code === "network"
          ? "Impossible de joindre le service. Vérifiez votre connexion."
          : "Impossible de joindre le service.");
      }
    } catch {
      setError("Impossible de joindre le service. Vérifiez votre connexion.");
    } finally {
      setStatus("idle");
    }
  }

  if (step === 1) {
    return (
      <form className={styles.form} onSubmit={submitEmail} noValidate>
        {error ? <p className={styles.alert} role="alert">{error}</p> : null}
        <div className={styles.field}>
          <label htmlFor="signup-email">Adresse email</label>
          <input id="signup-email" name="email" type="email" autoComplete="email" required
            value={email} onChange={(event) => setEmail(event.target.value)}
            aria-invalid={fieldErrors.email ? "true" : "false"}
            aria-describedby={fieldErrors.email ? "signup-email-error" : undefined} />
          {fieldErrors.email ? <p id="signup-email-error" className={styles.error}>{fieldErrors.email[0]}</p> : null}
        </div>
        <button className={styles.submit} type="submit" disabled={status === "submitting"}>
          {status === "submitting" ? "Envoi en cours…" : "Recevoir le code"}
        </button>
      </form>
    );
  }

  return (
    <form className={styles.form} onSubmit={submitConfirm} noValidate>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      <p>Adresse : <strong>{email}</strong></p>
      <div className={styles.field}>
        <label htmlFor="signup-code">Code reçu</label>
        <input id="signup-code" name="code" required value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-invalid={fieldErrors.code ? "true" : "false"}
          aria-describedby={fieldErrors.code ? "signup-code-error" : undefined} />
        {fieldErrors.code ? <p id="signup-code-error" className={styles.error}>{fieldErrors.code[0]}</p> : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="signup-display-name">Nom affiché</label>
        <input id="signup-display-name" name="display_name" autoComplete="name" required value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          aria-invalid={fieldErrors.display_name ? "true" : "false"}
          aria-describedby={fieldErrors.display_name ? "signup-display-name-error" : undefined} />
        {fieldErrors.display_name ? <p id="signup-display-name-error" className={styles.error}>{fieldErrors.display_name[0]}</p> : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="signup-password">Mot de passe</label>
        <input id="signup-password" name="password" type="password" autoComplete="new-password" required value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={fieldErrors.password ? "true" : "false"}
          aria-describedby={fieldErrors.password ? "signup-password-error" : "signup-password-help"} />
        <p id="signup-password-help">12 caractères minimum, différent du nom affiché et de l’adresse email.</p>
        {fieldErrors.password ? <p id="signup-password-error" className={styles.error}>{fieldErrors.password[0]}</p> : null}
      </div>
      <button className={styles.submit} type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Confirmation en cours…" : "Confirmer l’inscription"}
      </button>
    </form>
  );
}
