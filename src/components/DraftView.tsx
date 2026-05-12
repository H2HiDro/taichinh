"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type Draft,
  deleteDraft,
  downloadDraftAsFile,
  loadDraft,
} from "@/lib/drafts";
import { ARTICLE_CATEGORIES } from "@/lib/feed";
import { parseMarkdown } from "@/lib/markdown";
import { ArticleBody } from "@/components/ArticleBody";
import { notifyDraftsChanged } from "@/components/DraftList";
import { ChevronLeftIcon } from "@/components/icons";

const STORAGE_EVENT = "taichinh:drafts-updated";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORAGE_EVENT, handler);
  };
}

// Cache snapshot per id to avoid useSyncExternalStore infinite loops.
const snapshotCache = new Map<string, { key: string; value: Draft | null }>();

function getSnapshotFactory(id: string) {
  return (): Draft | null => {
    if (typeof window === "undefined") return null;
    const draft = loadDraft(id);
    const key = draft ? `${draft.id}:${draft.updatedAt}` : "missing";
    const cached = snapshotCache.get(id);
    if (cached && cached.key === key) return cached.value;
    snapshotCache.set(id, { key, value: draft });
    return draft;
  };
}

const SERVER_NULL = null;
function getServerSnapshot() {
  return SERVER_NULL;
}

export function DraftView({ id }: { id: string }) {
  const getSnapshot = useMemo(() => getSnapshotFactory(id), [id]);
  const draft = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const blocks = useMemo(
    () => (draft ? parseMarkdown(draft.content) : []),
    [draft],
  );
  const router = useRouter();

  const onDelete = () => {
    if (!draft) return;
    if (typeof window !== "undefined" && !window.confirm("Xóa bản nháp này?")) return;
    deleteDraft(draft.id);
    notifyDraftsChanged();
    router.push("/drafts");
  };

  // Detect "loaded but not found" — must distinguish from initial server snapshot
  const hasMounted = typeof window !== "undefined";
  if (!hasMounted) {
    return <p className="text-sm text-text-muted">Đang tải bản nháp…</p>;
  }
  if (draft === null) {
    return (
      <div className="rounded-xl border border-dashed border-border-default p-12 text-center">
        <p className="text-base text-text-muted">
          Không tìm thấy bản nháp này trong trình duyệt của bạn.
        </p>
        <p className="mt-1 text-xs text-text-muted">
          Bản nháp chỉ tồn tại trên thiết bị nơi nó được tạo.
        </p>
        <Link
          href="/drafts"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-brand-gold px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-gold-dark"
        >
          ← Quay lại danh sách nháp
        </Link>
      </div>
    );
  }

  return (
    <article className="space-y-8">
      <Link
        href="/drafts"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-brand-gold-darker transition-colors dark:hover:text-primary"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        Tất cả bản nháp
      </Link>

      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-gold">
          {draft.category || ARTICLE_CATEGORIES[0]}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight text-text-strong dark:text-foreground">
          {draft.title || "Bài viết không tiêu đề"}
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          {new Date(draft.updatedAt).toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </header>

      <div className="rounded-2xl border border-border-default bg-white p-6 sm:p-10 dark:bg-card">
        {blocks.length === 0 ? (
          <p className="text-sm text-text-muted">Bản nháp này chưa có nội dung.</p>
        ) : (
          <ArticleBody blocks={blocks} unoptimizedImages />
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border-default pt-5">
        <Link
          href={`/write?id=${draft.id}`}
          className="inline-flex items-center justify-center rounded-md bg-brand-gold px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-gold-dark"
        >
          Mở trình soạn thảo
        </Link>
        <button
          type="button"
          onClick={() => downloadDraftAsFile(draft)}
          className="inline-flex items-center justify-center rounded-md border border-brand-gold px-5 py-2.5 text-sm font-bold text-brand-gold-darker transition-colors hover:bg-brand-gold-tint dark:text-primary dark:hover:bg-accent"
        >
          Tải về .md
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="ml-auto inline-flex items-center justify-center rounded-md border border-brand-red/40 px-4 py-2.5 text-sm font-bold text-brand-red transition-colors hover:bg-brand-red/10"
        >
          Xóa bản nháp
        </button>
      </div>
    </article>
  );
}

