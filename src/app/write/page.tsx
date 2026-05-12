import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BlockEditor } from "@/components/BlockEditor";

export const metadata: Metadata = {
  title: "Viết bài – taichinh.de",
  description:
    "Soạn bài viết bằng Markdown — bản nháp lưu trong trình duyệt, không cần đăng nhập, không gửi lên máy chủ.",
};

export default function WritePage() {
  return (
    <>
      <Header />
      <main className="flex-1" style={{ paddingTop: "var(--header-height)" }}>
        <section className="bg-surface-soft py-10 lg:py-14">
          <div className="dvag-container">
            <header className="max-w-3xl">
              <p className="text-sm font-bold uppercase tracking-wider text-brand-gold">
                Viết blog
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight text-text-strong dark:text-foreground">
                Soạn bài viết của bạn
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-text-default dark:text-foreground/85">
                Soạn bài viết theo từng phần — chọn loại nội dung (đoạn văn, tiêu đề, danh sách, ảnh, lời nhắn),
                điền thông tin và sắp xếp thứ tự. Bản nháp được lưu trong{" "}
                <span className="font-bold">localStorage của trình duyệt</span> — không gửi lên máy chủ,
                không cần tài khoản. Hỗ trợ <code className="rounded bg-brand-gold-tint px-1.5 py-0.5 text-sm dark:bg-accent">**chữ đậm**</code>{" "}
                inline trong văn bản.
              </p>
            </header>
          </div>
        </section>
        <section className="bg-surface py-10">
          <div className="dvag-container">
            <Suspense fallback={<p className="text-sm text-text-muted">Đang tải trình soạn thảo…</p>}>
              <BlockEditor />
            </Suspense>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
