"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  deleteDraft,
  type Draft,
  downloadDraftAsFile,
  loadDrafts,
} from "@/lib/drafts";

const STORAGE_EVENT = "taichinh:drafts-updated";
const SERVER_SNAPSHOT: Draft[] = [];

let cachedKey = "";
let cachedSnapshot: Draft[] = SERVER_SNAPSHOT;

function snapshotKey(list: Draft[]): string {
  return list.map((d) => `${d.id}:${d.updatedAt}`).join("|");
}

function getSnapshot(): Draft[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const list = loadDrafts();
  const key = snapshotKey(list);
  if (key === cachedKey) return cachedSnapshot;
  cachedKey = key;
  cachedSnapshot = list;
  return list;
}

function getServerSnapshot(): Draft[] {
  return SERVER_SNAPSHOT;
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    cachedKey = "";
    callback();
  };
  window.addEventListener("storage", handler);
  window.addEventListener(STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORAGE_EVENT, handler);
  };
}

export function notifyDraftsChanged() {
  if (typeof window === "undefined") return;
  cachedKey = "";
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function DraftList() {
  const drafts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const onDelete = (id: string) => {
    if (typeof window === "undefined") return;
    if (!window.confirm("Xóa bản nháp này?")) return;
    deleteDraft(id);
    notifyDraftsChanged();
  };

  if (drafts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border-default p-12 text-center">
        <p className="text-base text-text-muted">Chưa có bản nháp nào.</p>
        <p className="mt-1 text-xs text-text-muted">
          Bản nháp được lưu trong localStorage của trình duyệt — chỉ trên thiết bị này.
        </p>
        <Link
          href="/write"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-brand-gold px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-gold-dark"
        >
          Viết bài đầu tiên
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {drafts.map((d) => {
        const preview = d.content.replace(/[#>*\-]/g, "").trim().slice(0, 200);
        return (
          <li key={d.id}>
            <article className="flex h-full flex-col gap-3 rounded-xl border border-border-default bg-white p-5 transition-colors hover:border-brand-gold dark:bg-card dark:hover:border-primary">
              <Link
                href={`/drafts/${d.id}`}
                className="block flex-1"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-brand-gold">
                  Bản nháp
                </p>
                <h3 className="mt-1.5 text-lg font-bold leading-snug text-text-strong hover:text-brand-gold-darker dark:text-foreground dark:hover:text-primary">
                  {d.title || "Bản nháp không tiêu đề"}
                </h3>
                <p className="mt-2 text-xs text-text-muted">
                  {new Date(d.updatedAt).toLocaleString("vi-VN")}
                </p>
                {preview && (
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-text-default dark:text-foreground/80">
                    {preview}
                  </p>
                )}
              </Link>
              <div className="flex flex-wrap gap-1.5 border-t border-divider pt-3">
                <Link
                  href={`/drafts/${d.id}`}
                  className="inline-flex items-center justify-center rounded-md bg-brand-gold px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-gold-dark"
                >
                  Xem
                </Link>
                <Link
                  href={`/write?id=${d.id}`}
                  className="inline-flex items-center justify-center rounded-md border border-brand-gold px-3 py-1.5 text-xs font-bold text-brand-gold-darker transition-colors hover:bg-brand-gold-tint dark:text-primary dark:hover:bg-accent"
                >
                  Sửa
                </Link>
                <button
                  type="button"
                  onClick={() => downloadDraftAsFile(d)}
                  className="inline-flex items-center justify-center rounded-md border border-border-default px-3 py-1.5 text-xs font-bold text-text-default transition-colors hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:text-foreground/80 dark:hover:bg-accent"
                >
                  .md
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(d.id)}
                  className="ml-auto inline-flex items-center justify-center rounded-md border border-brand-red/40 px-3 py-1.5 text-xs font-bold text-brand-red transition-colors hover:bg-brand-red/10"
                >
                  Xóa
                </button>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
