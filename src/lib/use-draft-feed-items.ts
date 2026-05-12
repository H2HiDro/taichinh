"use client";

import { useSyncExternalStore } from "react";
import { loadDrafts } from "@/lib/drafts";
import { draftAsFeedItem, type FeedItem } from "@/lib/feed";

const STORAGE_EVENT = "taichinh:drafts-updated";
const SERVER_SNAPSHOT: FeedItem[] = [];

let cachedKey = "";
let cachedSnapshot: FeedItem[] = SERVER_SNAPSHOT;

function getSnapshot(): FeedItem[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const drafts = loadDrafts();
  const key = drafts.map((d) => `${d.id}:${d.updatedAt}`).join("|");
  if (key === cachedKey) return cachedSnapshot;
  cachedKey = key;
  cachedSnapshot = drafts.map(draftAsFeedItem);
  return cachedSnapshot;
}

function getServerSnapshot(): FeedItem[] {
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

export function useDraftFeedItems(): FeedItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
