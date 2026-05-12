"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type Draft,
  downloadDraftAsFile,
  loadDraft,
  newDraftId,
  saveDraft,
} from "@/lib/drafts";
import { blocksToMarkdown, parseMarkdown } from "@/lib/markdown";
import { notifyDraftsChanged } from "@/components/DraftList";
import { ArticleBody } from "@/components/ArticleBody";
import { ARTICLE_CATEGORIES } from "@/lib/feed";
import type { Block } from "@/types/content";

const DEFAULT_CATEGORY = ARTICLE_CATEGORIES[0];

type BlockType = Block["type"];

const BLOCK_TYPES: { value: BlockType; label: string; emoji: string }[] = [
  { value: "p", label: "Đoạn văn", emoji: "¶" },
  { value: "h2", label: "Tiêu đề lớn (H2)", emoji: "H₂" },
  { value: "h3", label: "Tiêu đề nhỏ (H3)", emoji: "H₃" },
  { value: "ul", label: "Danh sách (•)", emoji: "•" },
  { value: "ol", label: "Danh sách số (1.)", emoji: "1." },
  { value: "img", label: "Hình ảnh", emoji: "🖼" },
  { value: "callout", label: "Lời nhắn / Quote", emoji: "💬" },
];

function emptyBlock(type: BlockType): Block {
  switch (type) {
    case "h2":
    case "h3":
    case "p":
    case "callout":
      return { type, text: "" };
    case "ul":
    case "ol":
      return { type, items: [""] };
    case "img":
      return { type, src: "", alt: "" };
  }
}

const DEFAULT_BLOCKS: Block[] = [
  { type: "h2", text: "Tiêu đề phần đầu tiên" },
  {
    type: "p",
    text: "Mở đầu bài viết của bạn ở đây. Có thể dùng **chữ đậm** để nhấn mạnh.",
  },
  {
    type: "ul",
    items: ["Ý chính 1", "Ý chính 2 với **chữ đậm**", "Ý chính 3"],
  },
];

export function BlockEditor() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  return <EditorInner key={editId ?? "new"} editId={editId} />;
}

function EditorInner({ editId }: { editId: string | null }) {
  const router = useRouter();

  // Lazy init from localStorage
  const initial = useMemo<{
    id: string;
    title: string;
    blocks: Block[];
    savedAt: number | null;
    category: string;
  }>(() => {
    if (editId) {
      const existing = loadDraft(editId);
      if (existing) {
        return {
          id: existing.id,
          title: existing.title,
          blocks: parseMarkdown(existing.content),
          savedAt: existing.updatedAt,
          category: existing.category || DEFAULT_CATEGORY,
        };
      }
    }
    return {
      id: editId ?? newDraftId(),
      title: "",
      blocks: DEFAULT_BLOCKS,
      savedAt: null,
      category: DEFAULT_CATEGORY,
    };
  }, [editId]);

  const [id] = useState<string>(initial.id);
  const [title, setTitle] = useState<string>(initial.title);
  const [blocks, setBlocks] = useState<Block[]>(initial.blocks);
  const [savedAt, setSavedAt] = useState<number | null>(initial.savedAt);
  const [category, setCategory] = useState<string>(initial.category);
  const [showPreview, setShowPreview] = useState(false);

  const updateBlock = (idx: number, next: Block) => {
    setBlocks((bs) => bs.map((b, i) => (i === idx ? next : b)));
  };
  const removeBlock = (idx: number) => {
    setBlocks((bs) => (bs.length === 1 ? bs : bs.filter((_, i) => i !== idx)));
  };
  const moveBlock = (idx: number, dir: -1 | 1) => {
    setBlocks((bs) => {
      const next = [...bs];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return bs;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };
  const addBlock = (type: BlockType, afterIdx?: number) => {
    setBlocks((bs) => {
      const newBlock = emptyBlock(type);
      if (afterIdx === undefined) return [...bs, newBlock];
      const next = [...bs];
      next.splice(afterIdx + 1, 0, newBlock);
      return next;
    });
  };
  const changeBlockType = (idx: number, type: BlockType) => {
    setBlocks((bs) =>
      bs.map((b, i) => {
        if (i !== idx) return b;
        const fresh = emptyBlock(type);
        // Try to preserve text content where possible
        if ("text" in b && "text" in fresh) return { ...fresh, text: b.text };
        if ("items" in b && "items" in fresh) return { ...fresh, items: b.items };
        if ("text" in b && "items" in fresh) return { ...fresh, items: [b.text] };
        if ("items" in b && "text" in fresh) return { ...fresh, text: b.items.join(" / ") };
        return fresh;
      }),
    );
  };

  const buildDraft = (): Draft => ({
    id,
    title: title.trim() || "Bài viết không tiêu đề",
    content: blocksToMarkdown(blocks),
    updatedAt: Date.now(),
    category,
  });

  const onSave = () => {
    const toSave = buildDraft();
    saveDraft(toSave);
    notifyDraftsChanged();
    setSavedAt(toSave.updatedAt);
    return toSave;
  };
  const onSaveAndExit = () => {
    onSave();
    router.push("/drafts");
  };
  const onExport = () => {
    const toSave = onSave();
    downloadDraftAsFile(toSave);
  };

  return (
    <div className="space-y-6">
      {/* Title + Category */}
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-text-muted">
            Tiêu đề bài viết
          </label>
          <input
            type="text"
            placeholder="Ví dụ: Kế hoạch tiết kiệm cho người Việt tại Đức"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-border-default bg-white px-4 py-3 text-2xl sm:text-3xl font-bold text-text-strong placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-card dark:text-foreground"
          />
        </div>
        <div className="sm:min-w-[12rem]">
          <label className="block text-xs font-bold uppercase tracking-wider text-text-muted">
            Chủ đề
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-border-default bg-white px-3 py-3 text-sm font-bold text-text-strong focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-card dark:text-foreground"
          >
            {ARTICLE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* View toggle */}
      <div className="flex items-center justify-between gap-4 border-y border-border-default py-3">
        <p className="text-sm font-bold text-text-strong dark:text-foreground">
          Nội dung bài viết
        </p>
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md border border-brand-gold px-3 py-1.5 text-xs font-bold text-brand-gold-darker transition-colors hover:bg-brand-gold-tint dark:text-primary dark:hover:bg-accent"
        >
          {showPreview ? "Ẩn xem trước" : "Xem trước"}
        </button>
      </div>

      <div className={"grid gap-6 " + (showPreview ? "lg:grid-cols-2" : "grid-cols-1")}>
        {/* Editor */}
        <div className="space-y-4">
          {blocks.map((block, idx) => (
            <SectionCard
              key={idx}
              idx={idx}
              total={blocks.length}
              block={block}
              onChange={(b) => updateBlock(idx, b)}
              onRemove={() => removeBlock(idx)}
              onMove={(dir) => moveBlock(idx, dir)}
              onChangeType={(type) => changeBlockType(idx, type)}
              onInsertAfter={(type) => addBlock(type, idx)}
            />
          ))}

          {/* Add at end */}
          <div className="rounded-xl border-2 border-dashed border-border-default p-4 dark:border-border">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-text-muted">
              Thêm phần mới
            </p>
            <div className="flex flex-wrap gap-2">
              {BLOCK_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => addBlock(t.value)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-white px-3 py-1.5 text-xs font-bold text-text-default transition-colors hover:border-brand-gold hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:bg-card dark:text-foreground/80 dark:hover:bg-accent dark:hover:text-primary"
                >
                  <span className="font-mono text-[10px]">{t.emoji}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:self-start">
            <div className="rounded-xl border border-border-default bg-white p-5 dark:bg-card">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">
                Xem trước
              </p>
              <div className="max-h-[70vh] overflow-y-auto rounded-md bg-surface-soft p-5 dark:bg-background">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-gold">
                  {category}
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-text-strong dark:text-foreground">
                  {title || "Bài viết không tiêu đề"}
                </h1>
                <div className="mt-5">
                  <ArticleBody blocks={blocks} unoptimizedImages />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex flex-col items-stretch gap-3 border-t border-border-default pt-5 sm:flex-row sm:items-center">
        <div className="text-xs text-text-muted">
          {savedAt
            ? `Đã lưu lúc ${new Date(savedAt).toLocaleString("vi-VN")} (chỉ trên trình duyệt này)`
            : "Chưa lưu — bản nháp sẽ được lưu trong localStorage."}
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Link
            href="/drafts"
            className="inline-flex items-center justify-center rounded-md border border-border-default px-4 py-2.5 text-sm font-bold text-text-default transition-colors hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:text-foreground/80 dark:hover:bg-accent dark:hover:text-primary"
          >
            Tất cả nháp
          </Link>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center justify-center rounded-md border border-brand-gold bg-white px-4 py-2.5 text-sm font-bold text-brand-gold-darker transition-colors hover:bg-brand-gold-tint dark:bg-card dark:text-primary"
          >
            Tải về .md
          </button>
          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center justify-center rounded-md border border-brand-gold bg-white px-4 py-2.5 text-sm font-bold text-brand-gold-darker transition-colors hover:bg-brand-gold-tint dark:bg-card dark:text-primary"
          >
            Lưu nháp
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="inline-flex items-center justify-center rounded-md bg-brand-gold px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-gold-dark"
          >
            Lưu &amp; thoát
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Per-section card                                                         */
/* ------------------------------------------------------------------------ */

interface SectionCardProps {
  idx: number;
  total: number;
  block: Block;
  onChange: (b: Block) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onChangeType: (type: BlockType) => void;
  onInsertAfter: (type: BlockType) => void;
}

function SectionCard({
  idx,
  total,
  block,
  onChange,
  onRemove,
  onMove,
  onChangeType,
  onInsertAfter,
}: SectionCardProps) {
  const [showInsertMenu, setShowInsertMenu] = useState(false);

  return (
    <div className="rounded-xl border border-border-default bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:bg-card">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-divider px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-brand-gold-tint px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-gold-deepest dark:bg-accent dark:text-primary">
            #{idx + 1}
          </span>
          <select
            value={block.type}
            onChange={(e) => onChangeType(e.target.value as BlockType)}
            className="rounded-md border border-border-default bg-surface-soft px-2 py-1 text-xs font-bold text-text-strong focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
          >
            {BLOCK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <ToolbarBtn
            disabled={idx === 0}
            onClick={() => onMove(-1)}
            label="↑"
            title="Di chuyển lên"
          />
          <ToolbarBtn
            disabled={idx === total - 1}
            onClick={() => onMove(1)}
            label="↓"
            title="Di chuyển xuống"
          />
          <ToolbarBtn
            disabled={total <= 1}
            onClick={onRemove}
            label="✕"
            title="Xóa phần này"
            danger
          />
        </div>
      </div>

      {/* Body — type-specific inputs */}
      <div className="p-4">
        {block.type === "h2" && (
          <input
            type="text"
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Tiêu đề lớn (H2)"
            className="w-full rounded-md border border-border-default bg-surface-soft px-3 py-2.5 text-xl font-bold text-text-strong placeholder:font-normal placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
          />
        )}
        {block.type === "h3" && (
          <input
            type="text"
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Tiêu đề nhỏ (H3)"
            className="w-full rounded-md border border-border-default bg-surface-soft px-3 py-2.5 text-lg font-bold text-text-strong placeholder:font-normal placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
          />
        )}
        {(block.type === "p" || block.type === "callout") && (
          <>
            <textarea
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              rows={block.type === "callout" ? 2 : 4}
              placeholder={
                block.type === "callout"
                  ? "Lời nhắn quan trọng (📞 Bạn cần tư vấn?)"
                  : "Đoạn văn — dùng **chữ đậm** để nhấn"
              }
              className="w-full resize-y rounded-md border border-border-default bg-surface-soft px-3 py-2.5 text-base leading-relaxed text-text-strong placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
            />
            <p className="mt-1.5 text-xs text-text-muted">
              Mẹo: bao quanh từ bằng <code className="rounded bg-brand-gold-tint px-1 dark:bg-accent">**</code> để in đậm.
            </p>
          </>
        )}
        {(block.type === "ul" || block.type === "ol") && (
          <ListEditor
            ordered={block.type === "ol"}
            items={block.items}
            onChange={(items) => onChange({ ...block, items })}
          />
        )}
        {block.type === "img" && (
          <ImageEditor
            src={block.src}
            alt={block.alt ?? ""}
            onChange={(src, alt) => onChange({ type: "img", src, alt: alt || undefined })}
          />
        )}
      </div>

      {/* Insert after */}
      <div className="relative border-t border-divider px-4 py-2">
        <button
          type="button"
          onClick={() => setShowInsertMenu((v) => !v)}
          className="text-xs font-bold text-brand-gold-darker hover:underline dark:text-primary"
        >
          {showInsertMenu ? "Đóng menu" : "+ Thêm phần ngay sau đây"}
        </button>
        {showInsertMenu && (
          <div className="mt-2 flex flex-wrap gap-2 pb-1">
            {BLOCK_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  onInsertAfter(t.value);
                  setShowInsertMenu(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-surface-soft px-2.5 py-1 text-xs font-bold text-text-default transition-colors hover:border-brand-gold hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:bg-background dark:text-foreground/80 dark:hover:bg-accent dark:hover:text-primary"
              >
                <span className="font-mono text-[10px]">{t.emoji}</span>
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* List editor (ul / ol)                                                    */
/* ------------------------------------------------------------------------ */

function ListEditor({
  ordered,
  items,
  onChange,
}: {
  ordered: boolean;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const update = (i: number, value: string) =>
    onChange(items.map((it, idx) => (idx === i ? value : it)));
  const add = () => onChange([...items, ""]);
  const remove = (i: number) =>
    onChange(items.length === 1 ? [""] : items.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const next = [...items];
    const target = i + dir;
    if (target < 0 || target >= next.length) return;
    [next[i], next[target]] = [next[target], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="shrink-0 select-none pt-2.5 text-sm font-bold text-text-muted">
            {ordered ? `${i + 1}.` : "•"}
          </span>
          <input
            type="text"
            value={item}
            onChange={(e) => update(i, e.target.value)}
            placeholder={`Mục ${i + 1}`}
            className="flex-1 rounded-md border border-border-default bg-surface-soft px-3 py-2 text-sm text-text-strong placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
          />
          <div className="flex shrink-0 gap-1">
            <ToolbarBtn disabled={i === 0} onClick={() => move(i, -1)} label="↑" />
            <ToolbarBtn disabled={i === items.length - 1} onClick={() => move(i, 1)} label="↓" />
            <ToolbarBtn disabled={items.length === 1} onClick={() => remove(i)} label="✕" danger />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="inline-flex items-center gap-1 rounded-md border border-dashed border-border-default px-3 py-1.5 text-xs font-bold text-text-default transition-colors hover:border-brand-gold hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:text-foreground/80 dark:hover:bg-accent dark:hover:text-primary"
      >
        + Thêm mục
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Image editor                                                             */
/* ------------------------------------------------------------------------ */

function ImageEditor({
  src,
  alt,
  onChange,
}: {
  src: string;
  alt: string;
  onChange: (src: string, alt: string) => void;
}) {
  const isHashnode = src.startsWith("https://cdn.hashnode.com/");
  const isLocal = src.startsWith("/images/");
  const canPreview = isHashnode || isLocal;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-text-muted">
          URL hình ảnh
        </label>
        <input
          type="url"
          value={src}
          onChange={(e) => onChange(e.target.value, alt)}
          placeholder="https://… hoặc /images/…"
          className="mt-1 w-full rounded-md border border-border-default bg-surface-soft px-3 py-2 text-sm text-text-strong placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
        />
        <p className="mt-1 text-xs text-text-muted">
          Hỗ trợ ảnh local <code>/images/...</code> hoặc Hashnode CDN <code>cdn.hashnode.com</code>.
        </p>
      </div>
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-text-muted">
          Mô tả ảnh (alt)
        </label>
        <input
          type="text"
          value={alt}
          onChange={(e) => onChange(src, e.target.value)}
          placeholder="Mô tả ngắn gọn nội dung ảnh"
          className="mt-1 w-full rounded-md border border-border-default bg-surface-soft px-3 py-2 text-sm text-text-strong placeholder:text-text-muted focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 dark:bg-background dark:text-foreground"
        />
      </div>
      {src && (
        <div className="rounded-md border border-border-default bg-surface-soft p-2 dark:bg-background">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-text-muted">
            Xem trước
          </p>
          {canPreview ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded">
              <Image src={src} alt={alt} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" />
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              URL bên ngoài sẽ hiển thị trong bài, nhưng không xem trước được vì chưa whitelist.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Tiny toolbar button                                                      */
/* ------------------------------------------------------------------------ */

function ToolbarBtn({
  label,
  onClick,
  title,
  disabled,
  danger,
}: {
  label: string;
  onClick: () => void;
  title?: string;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={
        "inline-flex h-7 w-7 items-center justify-center rounded-md border text-sm font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed " +
        (danger
          ? "border-brand-red/40 text-brand-red hover:bg-brand-red/10"
          : "border-border-default text-text-default hover:border-brand-gold hover:bg-brand-gold-tint hover:text-brand-gold-darker dark:text-foreground/80 dark:hover:bg-accent dark:hover:text-primary")
      }
    >
      {label}
    </button>
  );
}
