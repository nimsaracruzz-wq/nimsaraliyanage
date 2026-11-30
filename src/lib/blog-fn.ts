import { createServerFn } from "@tanstack/react-start";
import type { BlogPost, SiteSeoConfig } from "./posts";

export const getPublicBlogDataFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getBlogPosts, getSiteSeoConfig } = await import("./store-config.server");
  const [allPosts, siteSeo] = await Promise.all([getBlogPosts(), getSiteSeoConfig()]);
  const published = allPosts
    .filter((p) => p.status === "PUBLISHED" && !p.seo?.noIndex)
    .sort((a, b) => new Date(b.publishedAtIso).getTime() - new Date(a.publishedAtIso).getTime());
  return {
    posts: published as BlogPost[],
    siteSeo: siteSeo as SiteSeoConfig,
  };
});

export const getPublicBlogPostFn = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const { getBlogPosts, getSiteSeoConfig } = await import("./store-config.server");
    const [allPosts, siteSeo] = await Promise.all([getBlogPosts(), getSiteSeoConfig()]);
    const published = allPosts.filter((p) => p.status === "PUBLISHED");
    const post = published.find((p) => p.slug === slug) ?? null;
    const relatedPosts = published
      .filter((p) => p.slug !== slug && !p.seo?.noIndex)
      .slice(0, 2);
    return {
      post: post as BlogPost | null,
      relatedPosts: relatedPosts as BlogPost[],
      siteSeo: siteSeo as SiteSeoConfig,
    };
  });

export const getHomeSeoAndInsightsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getBlogPosts, getSiteSeoConfig } = await import("./store-config.server");
  const [allPosts, siteSeo] = await Promise.all([getBlogPosts(), getSiteSeoConfig()]);
  const latestPosts = allPosts
    .filter((p) => p.status === "PUBLISHED" && !p.seo?.noIndex)
    .sort((a, b) => new Date(b.publishedAtIso).getTime() - new Date(a.publishedAtIso).getTime())
    .slice(0, 3);
  return {
    latestPosts: latestPosts as BlogPost[],
    siteSeo: siteSeo as SiteSeoConfig,
  };
});
