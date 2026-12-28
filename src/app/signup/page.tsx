import type { Metadata } from "next";
import { SignupForm } from "@/components/molecules/signup-form/signup-form";
import styles from "./signup.module.css";

export const metadata: Metadata = { title: "Inscription — Blog ESTM" };

export default function SignupPage() {
  return (
    <main className={styles.signupPage}>
      <h1>Créer un compte</h1>
      <SignupForm />
      <p><a href="/login">Se connecter</a></p>
    </main>
  );
}
