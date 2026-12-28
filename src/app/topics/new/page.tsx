import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { me, AuthRepositoryError } from "@/features/auth/auth-repository";
import { apiTopicRepository } from "@/features/topics/topic-repository";
import { TopicCreateForm } from "@/components/organisms/topic-create-form/topic-create-form";
import styles from "./new-topic.module.css";

export const dynamic = "force-dynamic";

export default async function NewTopicPage() {
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (!bearer) redirect("/login?next=%2Ftopics%2Fnew");
  try {
    await me(bearer);
  } catch (error) {
    if (error instanceof AuthRepositoryError && error.code === "unauthorized") {
      redirect("/login?next=%2Ftopics%2Fnew");
    }
    throw error;
  }
  const categories = await apiTopicRepository.listCategories();
  return (
    <main id="contenu" tabIndex={-1} className={styles.page}>
      <h1>Créer un sujet</h1>
      {categories.length === 0
        ? <p role="alert">Aucune catégorie n’est disponible actuellement.</p>
        : <TopicCreateForm categories={categories} />}
    </main>
  );
}
