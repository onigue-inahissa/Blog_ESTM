import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AccountSession } from "@/components/organisms/account-navigation/account-session";
import "./globals.css";
import styles from "./layout.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog officiel de l'ESTM",
  description: "Actualités, projets et discussions de la communauté ESTM.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className={styles.skipLink}>Aller au contenu</a>
        <header className={styles.siteHeader}>
          <div className={styles.headerInner}>
            <Link className={styles.brand} href="/" aria-label="Blog ESTM — accueil">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/estm-logo.png" alt="" width="52" height="52" />
              <span><strong>ESTM</strong><small>Blog institutionnel</small></span>
            </Link>
            <nav className={styles.primaryNav} aria-label="Navigation principale">
              <Link href="/">Accueil</Link>
              <Link href="/#contenu">Blog</Link>
              <Link href="/signup">Compte</Link>
            </nav>
            <nav aria-label="Compte" className={styles.accountNav}>
              <Suspense fallback={<a className={styles.loginLink} href="/login">Se connecter</a>}>
                <AccountSession />
              </Suspense>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
