import { apiTopicRepository } from "@/features/topics/topic-repository";
import { BlogIndexTemplate } from "@/components/templates/blog-index-template/blog-index-template";
import type { Category, Topic } from "@/domain/blog";
import { cookies } from "next/headers";
import { me } from "@/features/auth/auth-repository";

export const dynamic = "force-dynamic";

export default async function Home() {
  let categories: Category[] = [];
  let topics: Topic[] = [];
  let authenticated = false;
  const cookieStore = await cookies();
  const bearer = cookieStore.get("estm_session")?.value;
  if (bearer) {
    try {
      await me(bearer);
      authenticated = true;
    } catch {
      authenticated = false;
    }
  }
  [categories, topics] = await Promise.all([
    apiTopicRepository.listCategories(),
    apiTopicRepository.list(),
  ]);
  return <BlogIndexTemplate categories={categories} topics={topics} authenticated={authenticated} />;
}
