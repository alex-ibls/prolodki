"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode, type TransitionEvent } from "react";
import { PhotoFrame } from "@/components/photo-frame";
import { actionClass } from "@/components/styles";

export type BannerView = {
  id: number;
  title: string;
  lead: string;
  href: string;
  image: string;
};

export function HomeBanners({
  slides,
  top,
  bottom,
}: {
  slides: BannerView[];
  top: BannerView | null;
  bottom: BannerView | null;
}) {
  const tiles = [top, bottom].filter((item): item is BannerView => Boolean(item));
  if (slides.length === 0 && tiles.length === 0) return null;
  const paired = slides.length > 0 && tiles.length > 0;
  const split = paired && tiles.length === 2;
  const wide = slides.length > 0 && tiles.length === 0;
  return (
    <div className={paired ? "mb-5 grid gap-3 lg:grid-cols-[2fr_1fr]" : wide ? "relative left-1/2 mb-5 w-screen -translate-x-1/2" : "mb-5"}>
      {slides.length > 0 ? <BannerSlider slides={slides} paired={paired} wide={wide} /> : null}
      {tiles.length > 0 ? (
        <div className={`grid gap-3 ${split ? "lg:h-full lg:min-h-0 lg:grid-rows-2" : slides.length === 0 ? "max-w-xl" : ""}`}>
          {tiles.map((banner) => (
            <BannerFrame
              key={banner.id}
              banner={banner}
              className={split ? "aspect-[2/1] min-h-0 lg:aspect-auto lg:h-full" : "aspect-[2/1]"}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function BannerSlider({ slides, paired, wide }: { slides: BannerView[]; paired: boolean; wide: boolean }) {
  const count = slides.length;
  const loop = count > 1;
  const extended = loop ? [slides[count - 1], ...slides, slides[0]] : slides;
  const [pos, setPos] = useState(loop ? 1 : 0);
  const [motion, setMotion] = useState(true);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);
  const current = loop ? (pos <= 0 ? count - 1 : pos >= count + 1 ? 0 : pos - 1) : 0;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (motion) return;
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => setMotion(true));
    });
    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  }, [motion]);

  useEffect(() => {
    if (!loop || hover || reduced) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setMotion(true);
      setPos((value) => Math.min(value + 1, count + 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loop, hover, reduced, pos, count]);

  function step(delta: number) {
    if (!loop) return;
    if (reduced) {
      const next = (current + delta + count) % count;
      setMotion(false);
      setPos(next + 1);
      return;
    }
    setMotion(true);
    setPos((value) => Math.min(count + 1, Math.max(0, value + delta)));
  }

  function show(itemIndex: number) {
    if (!loop || itemIndex === current) return;
    if (reduced) {
      setMotion(false);
      setPos(itemIndex + 1);
      return;
    }
    setMotion(true);
    setPos(itemIndex + 1);
  }

  function settle(event: TransitionEvent<HTMLDivElement>) {
    if (event.propertyName !== "transform" || event.target !== event.currentTarget) return;
    if (pos === extended.length - 1) {
      setMotion(false);
      setPos(1);
    } else if (pos === 0) {
      setMotion(false);
      setPos(count);
    }
  }

  if (count === 0) return null;
  const aspect = wide ? "h-[min(28rem,42.8vw)]" : paired ? "aspect-[16/9] lg:aspect-[2/1]" : "aspect-[21/9]";
  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="карусель"
      aria-label="Баннеры"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className={`relative overflow-hidden rounded-3xl bg-[#0c1828] shadow-sm ${aspect}`}>
        <div
          className="flex h-full w-full"
          style={{
            transform: `translate3d(${-pos * 100}%, 0, 0)`,
            transition: motion && !reduced ? "transform 600ms cubic-bezier(0.22, 0.61, 0.36, 1)" : "none",
          }}
          onTransitionEnd={settle}
        >
          {extended.map((banner, itemIndex) => (
            <div key={`${banner.id}-${itemIndex}`} className="relative h-full shrink-0 grow-0 basis-full" aria-hidden={itemIndex !== pos} inert={itemIndex !== pos}>
              <BannerPicture banner={banner} />
              <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-black/60 from-0% via-black/25 via-42% to-transparent to-70%" />
              <BannerCopy banner={banner} wide={wide} />
            </div>
          ))}
        </div>
      </div>
      {loop ? (
        <>
          <SliderButton label="Предыдущий баннер" className="left-3" onClick={() => step(-1)}>
            <Chevron direction="left" />
          </SliderButton>
          <SliderButton label="Следующий баннер" className="right-3" onClick={() => step(1)}>
            <Chevron direction="right" />
          </SliderButton>
          <div className="absolute inset-x-0 bottom-3.5 z-20 flex justify-center gap-1.5">
            {slides.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Слайд ${itemIndex + 1}`}
                aria-current={itemIndex === current ? "true" : undefined}
                className={`h-2 w-2 rounded-full ${itemIndex === current ? "bg-white" : "bg-white/40"}`}
                onClick={() => show(itemIndex)}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function BannerPicture({ banner }: { banner: BannerView }) {
  const image = (
    <PhotoFrame path={banner.image} alt={bannerAlt(banner.title)} className="block h-full w-full object-cover object-center" />
  );
  if (!banner.href) return image;
  return (
    <BannerLink href={banner.href} className="block h-full">
      {image}
    </BannerLink>
  );
}

function BannerFrame({ banner, className }: { banner: BannerView; className: string }) {
  const image = (
    <PhotoFrame path={banner.image} alt={bannerAlt(banner.title)} className="block h-full w-full object-cover" />
  );
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#102033] shadow-sm ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-black/55 from-0% via-black/25 via-42% to-transparent to-68%" />
      <div className="absolute inset-0">
        {banner.href ? (
          <BannerLink href={banner.href} className="block h-full">
            {image}
          </BannerLink>
        ) : (
          image
        )}
      </div>
      <BannerCopy banner={banner} compact />
    </div>
  );
}

function BannerCopy({ banner, compact, wide }: { banner: BannerView; compact?: boolean; wide?: boolean }) {
  if (!banner.title && !banner.lead) return null;
  const accent = compact ? null : titleAccent(banner.title);
  const panel = (
    <div className={compact ? "pointer-events-auto max-w-[13rem] text-white" : "pointer-events-auto text-white"}>
      {banner.title ? (
        accent ? (
          <p className="leading-[0.92] tracking-tight">
            <span className="block text-[1.65rem] font-extrabold whitespace-nowrap text-white sm:text-[2rem]">{accent.plain}</span>
            <span className="mt-0.5 block origin-left -skew-x-6 text-[2.15rem] font-extrabold whitespace-nowrap text-navy italic sm:text-5xl">{accent.accent}</span>
          </p>
        ) : (
          <p className={`font-extrabold leading-[1.05] tracking-tight ${compact ? "text-lg sm:text-xl" : "max-w-[16rem] text-3xl sm:text-4xl"}`}>
            {banner.title}
          </p>
        )
      ) : null}
      {banner.lead ? (
        <p className={compact ? "mt-1 text-xs leading-4 text-white/90 sm:text-sm" : "mt-3 max-w-[14.5rem] text-sm leading-5 text-white/85"}>
          {banner.lead}
        </p>
      ) : null}
      {banner.href ? (
        <BannerLink href={banner.href} className={compact ? "mt-2 inline-flex text-sm font-semibold text-white" : `${actionClass} mt-5`}>
          {compact ? "Узнать больше →" : "Перейти в каталог →"}
        </BannerLink>
      ) : null}
    </div>
  );
  if (wide) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <div className="mx-auto w-full max-w-7xl px-3 pt-4 sm:px-4 sm:pt-6">{panel}</div>
      </div>
    );
  }
  return (
    <div className={`pointer-events-none absolute z-10 ${compact ? "top-4 right-10 left-4 sm:top-5 sm:left-5" : "top-1/2 left-16 -translate-y-[56%] sm:left-[4.75rem]"}`}>
      {panel}
    </div>
  );
}

function bannerAlt(title: string) {
  const text = title.replaceAll("\n", " ").trim();
  return text || "Баннер";
}

function titleAccent(title: string) {
  const lines = title
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length >= 2) return { plain: lines[0], accent: lines.slice(1).join(" ") };
  const match = title.match(/^(.*\S)\s+(ПОТЯНЕТ!)$/);
  if (!match) return null;
  return { plain: match[1], accent: match[2] };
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
