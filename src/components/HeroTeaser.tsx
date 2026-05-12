import Image from "next/image";
import Link from "next/link";
import { heroContent } from "@/lib/content";
import { ArrowRightIcon } from "@/components/icons";

export function HeroTeaser() {
  return (
    <section className="relative overflow-hidden bg-surface">
      <div className="dvag-container py-8 lg:py-12">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 lg:gap-0 overflow-hidden rounded-sm">
          <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-auto lg:col-span-7">
            <Image
              src={heroContent.image.src}
              alt={heroContent.image.alt}
              fill
              priority
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
          </div>

          <div className="relative lg:col-span-6 lg:-ml-[6%] lg:z-10 bg-brand-gold text-white flex">
            <div
              className="flex flex-col justify-center gap-5 px-6 py-10 sm:px-10 sm:py-14 lg:py-16 lg:pr-16 w-full
                         lg:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)] lg:pl-[16%]"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-white/95">
                {heroContent.eyebrow}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] xl:text-[52px] leading-[1.1] font-bold text-white">
                {heroContent.headline}
              </h1>
              <Link
                href={heroContent.cta.href}
                className="inline-flex items-center gap-2 self-start text-base font-bold text-white underline decoration-2 underline-offset-4 hover:no-underline"
              >
                {heroContent.cta.label}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
