"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./login-form.module.css";

type LoginFormProps = { redirectTo?: string };

export function LoginForm({ redirectTo = "/" }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "rate-limited">("idle");
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status !== "rate-limited" || retryAt === null) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (remaining === 0) {
        setStatus("idle");
        setRetryAt(null);
      }
    };
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [retryAt, status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextEmailError = email.trim() ? "" : "Saisissez votre adresse de connexion.";
    const nextPasswordError = password ? "" : "Saisissez votre mot de passe.";
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setError("");
    if (nextEmailError || nextPasswordError) {
      const first = nextEmailError ? "login-email" : "login-password";
      requestAnimationFrame(() => document.getElementById(first)?.focus());
      return;
    }
    if (status === "submitting" || status === "rate-limited") return;
    setStatus("submitting");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        const code = (await response.json().catch(() => null) as { error?: { code?: string } } | null)?.error?.code;
        if (response.status === 401) {
          setPassword("");
          setError("Adresse ou mot de passe incorrect.");
          setStatus("idle");
        } else if (response.status === 422) {
          setPassword("");
          setError("Vérifiez les informations saisies.");
          setStatus("idle");
        }
        else if (response.status === 429) {
          const retryHeader = response.headers.get("Retry-After");
          const seconds = Number.isFinite(Number(retryHeader)) && Number(retryHeader) > 0
            ? Math.ceil(Number(retryHeader))
            : 60;
          setRetryAt(Date.now() + seconds * 1000);
          setRetrySeconds(seconds);
          setStatus("rate-limited");
          setError(`Trop de tentatives. Nouvelle tentative disponible dans ${seconds} secondes.`);
          return;
        } else if (response.status === 403) {
          setError(code === "cross_site" ? "Requête de connexion refusée." : "Cette connexion est interdite.");
          setStatus("idle");
        } else if (response.status === 500) {
          setError("Le service rencontre une erreur. Réessayez.");
          setStatus("idle");
        } else if (response.status === 502) {
          setError("Le service est momentanément indisponible.");
          setStatus("idle");
        } else if (response.status === 503) {
          setError("Le service est momentanément indisponible.");
          setStatus("idle");
        } else {
          setError(code === "network" ? "Impossible de joindre le service. Vérifiez votre connexion." : "Impossible de joindre le service.");
          setStatus("idle");
        }
        return;
      }
      setPassword("");
      router.push(redirectTo);
    } catch {
      setError("Impossible de joindre le service. Vérifiez votre connexion puis réessayez.");
      setStatus("idle");
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      <div className={styles.field}>
        <label htmlFor="login-email">Adresse de connexion</label>
        <input id="login-email" name="email" type="email" autoComplete="email" required
          value={email} onChange={(event) => setEmail(event.target.value)}
          aria-invalid={emailError ? "true" : "false"}
          aria-describedby={emailError ? "login-email-error" : undefined} />
        {emailError ? <p id="login-email-error" className={styles.error}>{emailError}</p> : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="login-password">Mot de passe</label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required
          value={password} onChange={(event) => setPassword(event.target.value)}
          aria-invalid={passwordError ? "true" : "false"}
          aria-describedby={passwordError ? "login-password-error" : undefined} />
        {passwordError ? <p id="login-password-error" className={styles.error}>{passwordError}</p> : null}
      </div>
      <button className={styles.submit} type="submit" disabled={status !== "idle"}>
        {status === "submitting" ? "Connexion en cours…" : status === "rate-limited"
          ? `Réessayer dans ${retrySeconds}s`
          : "Se connecter"}
      </button>
    </form>
  );
}
