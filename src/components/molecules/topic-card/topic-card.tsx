import Link from "next/link";
import type { Topic } from "@/domain/blog";
import { CategoryLabel } from "@/components/molecules/category-label/category-label";
import styles from "./topic-card.module.css";

type TopicCardProps = {
  topic: Topic;
};

export function TopicCard({ topic }: TopicCardProps) {
  const commentLabel =
    topic.commentCount === null
      ? "Nombre de commentaires indisponible"
      : topic.commentCount === 0
        ? "0 commentaire"
        : topic.commentCount === 1
          ? "1 commentaire"
          : `${topic.commentCount} commentaires`;

  return (
    <article className={styles.card}>
      <div className={styles.category}>
        <CategoryLabel color={topic.category.color} name={topic.category.name} />
      </div>
      <div className={styles.copy}>
        <h3><Link href={`/topics/${topic.slug}`}>{topic.title}</Link></h3>
        <p className={styles.excerpt}>{topic.excerpt}</p>
      </div>
      <footer className={styles.footer}>
        <p className={styles.meta}>Par <strong>{topic.author.displayName}</strong> · {commentLabel}</p>
      </footer>
    </article>
  );
}
