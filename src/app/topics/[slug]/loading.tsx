import styles from "./loading.module.css";

export default function TopicLoading() {
  return (
    <main className={styles.loading} role="status" aria-label="Chargement du sujet et de ses commentaires">
      <p className={styles.label}>Chargement du sujet et de ses commentaires…</p>
      <div className={styles.skeletonTitle} aria-hidden="true" />
      <div className={styles.skeletonBody} aria-hidden="true" />
    </main>
  );
}
