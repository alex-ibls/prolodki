"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { PhotoFrame } from "@/components/photo-frame";

export type BannerView = {
  id: number;
  title: string;
  href: string;
  image: string;
};

export function HomeBanners({ slides, square }: { slides: BannerView[]; square: BannerView | null }) {
  if (slides.length === 0 && !square) return null;
  const paired = slides.length > 0 && Boolean(square);
  return (
    <div className={`mb-5 grid gap-3 ${paired ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
      {slides.length > 0 ? <BannerSlider slides={slides} paired={paired} /> : null}
      {square ? (
        <div className={slides.length > 0 ? "" : "max-w-sm"}>
          <BannerFrame banner={square} className="aspect-square" />
        </div>
      ) : null}
    </div>
  );
}

function BannerSlider({ slides, paired }: { slides: BannerView[]; paired: boolean }) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const count = slides.length;
  const safe = ((index % count) + count) % count;
  const slide = slides[safe];

  useEffect(() => {
    if (count < 2 || hover) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((current) => current + 1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, hover, safe]);

  if (!slide) return null;
  const aspect = paired ? "aspect-[16/9] lg:aspect-[2/1]" : "aspect-[21/9]";
  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="карусель"
      aria-label="Баннеры"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <BannerFrame banner={slide} className={aspect} />
      {count > 1 ? (
        <>
          <SliderButton label="Предыдущий баннер" className="left-3" onClick={() => setIndex((current) => current - 1)}>
            <Chevron direction="left" />
          </SliderButton>
          <SliderButton label="Следующий баннер" className="right-3" onClick={() => setIndex((current) => current + 1)}>
            <Chevron direction="right" />
          </SliderButton>
          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center">
            <div className="flex gap-1.5 rounded-full bg-deep/55 px-2 py-1.5">
              {slides.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Слайд ${itemIndex + 1}`}
                  aria-current={itemIndex === safe ? "true" : undefined}
                  className={`h-2 w-2 rounded-full ${itemIndex === safe ? "bg-white" : "bg-white/45"}`}
                  onClick={() => setIndex(itemIndex)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function BannerFrame({ banner, className }: { banner: BannerView; className: string }) {
  const image = (
    <PhotoFrame path={banner.image} alt={banner.title || "Баннер"} className="block h-full w-full object-cover" />
  );
  return (
    <div className={`relative overflow-hidden rounded-md bg-deep ${className}`}>
      <div className="absolute inset-0">
        {banner.href ? (
          <BannerLink href={banner.href} className="block h-full">
            {image}
          </BannerLink>
        ) : (
          image
        )}
      </div>
    </div>
  );
}

function BannerLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function SliderButton({
  label,
  className,
  onClick,
  children,
}: {
  label: string;
  className: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`absolute top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-deep shadow hover:bg-white ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d={direction === "left" ? "M14 6 8 12l6 6" : "m10 6 6 6-6 6"} />
    </svg>
  );
}
