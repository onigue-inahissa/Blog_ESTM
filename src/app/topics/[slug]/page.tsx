import Link from "next/link";
import { Suspense, use } from "react";
import { notFound } from "next/navigation";
import { apiTopicRepository, TopicRepositoryError, type TopicRepository } from "@/features/topics/topic-repository";
import { CategoryLabel } from "@/components/molecules/category-label/category-label";
import { cookies } from "next/headers";
import { CommentForm } from "@/components/organisms/comment-form/comment-form";
import styles from "./topic.module.css";

// The route uses request-time rendering so cookies and auth data are never reused.
export const dynamic = "force-dynamic";

type TopicPageProps = {
  params: Promise<{ slug: string }>;
};

function CommentsSection({
  topicId,
  authenticated,
  commentsPromise,
}: {
  topicId: string;
  authenticated: boolean;
  commentsPromise: Promise<
    | { comments: Awaited<ReturnType<TopicRepository["listComments"]>>; unavailable: false }
    | { comments: []; unavailable: true }
  >;
}) {
  const result = use(commentsPromise);
  const comments = result.comments;
  const commentsUnavailable = result.unavailable;

  return (
    <section aria-labelledby="comments-heading" className={styles.comments}>
      <h2 id="comments-heading">Commentaires</h2>
      {commentsUnavailable
        ? <p role="alert" className={styles.commentError}>Commentaires indisponibles</p>
        : null}
      {!commentsUnavailable && comments.length === 0
        ? <p>Aucun commentaire pour le moment.</p>
        : comments.map((comment) => (
            <article key={comment.id}>
              <p>{comment.author.displayName}</p>
              <p>{comment.body}</p>
            </article>
          ))}
      <CommentForm topicId={topicId} authenticated={authenticated} />
    </section>
  );
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { slug } = await params;
  let topic;
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  const authenticated = Boolean(bearer);
  try {
    topic = await apiTopicRepository.findBySlug(slug);
    if (!topic) notFound();
  } catch (error) {
    if (error instanceof TopicRepositoryError && error.code === "not-found") notFound();
    throw error;
  }
  const commentsPromise = apiTopicRepository.listComments(topic.id).then(
    (comments) => ({ comments, unavailable: false as const }),
    () => ({ comments: [] as [], unavailable: true as const }),
  );

  return (
    <main className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Fil d’Ariane">
        <Link href="/">Accueil</Link>
        <span aria-hidden="true">/</span>
        <span>Blog</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{topic.title}</span>
      </nav>
      <article className={styles.article}>
        <p className={styles.kicker}>Article de la communauté ESTM</p>
        <CategoryLabel color={topic.category.color} name={topic.category.name} />
        <h1>{topic.title}</h1>
        <p className={styles.meta}><strong>{topic.author.displayName}</strong> · Auteur</p>
        <p className={styles.body}>{topic.body}</p>
      </article>
      <Suspense fallback={<section aria-labelledby="comments-heading" className={styles.comments} role="status"><h2 id="comments-heading">Commentaires</h2><p>Chargement des commentaires…</p></section>}>
        <CommentsSection
          topicId={topic.id}
          authenticated={authenticated}
          commentsPromise={commentsPromise}
        />
      </Suspense>
    </main>
  );
}
