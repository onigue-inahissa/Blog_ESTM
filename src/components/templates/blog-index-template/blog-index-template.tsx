import type { Category, Topic } from "@/domain/blog";
import { CategoryNavigation } from "@/components/organisms/category-navigation/category-navigation";
import { TopicList } from "@/components/organisms/topic-list/topic-list";
import Link from "next/link";
import styles from "./blog-index-template.module.css";

type BlogIndexTemplateProps = {
  categories: Category[];
  topics: Topic[];
  authenticated: boolean;
};

export function BlogIndexTemplate({ categories, topics, authenticated }: BlogIndexTemplateProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heroContent}>
          <p className={styles.badge}><span aria-hidden="true">◆</span> Communauté institutionnelle</p>
          <p className={styles.school}>École supérieure de technologie et de management</p>
          <h1>Blog officiel de l’ESTM</h1>
          <p className={styles.subtitle}>Actualités du campus, projets étudiants et conversations utiles à toute la communauté.</p>
          <div className={styles.heroActions}>
            {authenticated
              ? <Link className={styles.primaryAction} href="/topics/new">Créer un sujet</Link>
              : <Link className={styles.primaryAction} href="/login?next=%2Ftopics%2Fnew">Se connecter pour créer un sujet</Link>}
            <a className={styles.secondaryAction} href="#contenu">Lire les actualités <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className={styles.heroMark} aria-hidden="true">
          <span>ESTM</span>
          <i />
        </div>
      </header>
      <main className={styles.main}>
        <CategoryNavigation categories={categories} />
        <TopicList id="contenu" tabIndex={-1} topics={topics} />
      </main>
    </div>
  );
}
