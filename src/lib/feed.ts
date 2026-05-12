// Unified feed item shape used by ArticleSlider, Archive, etc.
// Articles come from static lib/content.ts; drafts come from localStorage.
// Both are mapped to FeedItem so components can render them uniformly.

import type { Article } from "@/types/content";
import type { Draft } from "@/lib/drafts";

// Categories available when classifying user-written articles. These mirror
// the three top-level content sections in the header navigation.
export const ARTICLE_CATEGORIES = [
  "Đầu tư – Tiết kiệm",
  "Bảo hiểm",
  "Quỹ xây dựng",
] as const;
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

// Maps a user-chosen category to the matching /series/<slug> page so drafts
// appear in the right series list.
export const CATEGORY_TO_SERIES_SLUG: Record<string, string> = {
  "Đầu tư – Tiết kiệm": "invest",
  "Bảo hiểm": "insurance",
  "Quỹ xây dựng": "bauspar",
};

export type FeedItem = {
  slug: string; // article slug or draft id
  href: string; // /[slug] for articles, /drafts/[id] for drafts
  title: string;
  date: string; // human readable
  image: string; // path or remote URL
  excerpt?: string;
  category: string; // "Tài chính" / "Bảo hiểm" / "Bản nháp" …
  isDraft?: boolean;
};

export function articleAsFeedItem(
  a: Article,
  category: string = ARTICLE_CATEGORIES[0],
): FeedItem {
  return {
    slug: a.slug,
    href: `/${a.slug}`,
    title: a.title,
    date: a.date,
    image: a.image,
    excerpt: a.excerpt,
    category,
  };
}

const FALLBACK_DRAFT_IMAGE = "/images/article-03-tu-van-chuyen-nghiep.jpeg";

export function draftAsFeedItem(d: Draft): FeedItem {
  const image = extractFirstImage(d.content) ?? FALLBACK_DRAFT_IMAGE;
  const excerpt = extractExcerpt(d.content);
  // Use English-style date so it matches the article format and groups correctly
  const date = new Date(d.updatedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return {
    slug: d.id,
    href: `/drafts/${d.id}`,
    title: d.title || "Bài viết không tiêu đề",
    date,
    image,
    excerpt,
    // isDraft is kept as an internal flag so <Image> can mark these as
    // unoptimized (drafts may use arbitrary external image hosts), but UI
    // components no longer use it for visual labeling — drafts render as
    // regular articles.
    isDraft: true,
    category: d.category || ARTICLE_CATEGORIES[0],
  };
}

function extractFirstImage(md: string): string | undefined {
  const match = md.match(/!\[[^\]]*\]\(([^)]+)\)/);
  return match?.[1]?.trim();
}

function extractExcerpt(md: string): string {
  const cleaned = md
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/^[\-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\*\*/g, "")
    .trim();
  const firstChunk = cleaned.split(/\n+/).filter(Boolean)[0] ?? "";
  return firstChunk.slice(0, 200);
}
