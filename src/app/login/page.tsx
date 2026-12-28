import type { Metadata } from "next";
import { LoginForm } from "@/components/molecules/login-form/login-form";
import { safeLoginRedirect } from "@/features/auth/auth-redirect";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Connexion — Blog ESTM" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; signup?: string }> }) {
  const params = await searchParams;
  return (
    <main className={styles.loginPage}>
      <h1>Connexion</h1>
      {params.signup === "success" ? <p role="status">Inscription confirmée. Vous pouvez vous connecter.</p> : null}
      <LoginForm redirectTo={safeLoginRedirect(params.next)} />
      <p><a href="/signup">S’inscrire</a></p>
    </main>
  );
}
