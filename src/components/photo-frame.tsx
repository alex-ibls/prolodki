"use client";

import { useState } from "react";
import { mediaUrl } from "@/lib/cover";

export function PhotoFrame({
  path,
  alt = "",
  className = "",
  width,
  height,
}: {
  path?: string | null;
  alt?: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const [broken, setBroken] = useState(false);
  const sized = /(?:^|\s)(?:aspect-|h-|w-|size-)/.test(className);
  if (!path || broken) return <PhotoPlaceholder className={sized ? className : `h-64 w-full ${className}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={frameSrc(path, width)}
      alt={alt}
      width={width}
      height={height}
      draggable={false}
      className={className}
      onError={() => setBroken(true)}
    />
  );
}

function frameSrc(path: string, width?: number) {
  const url = mediaUrl(path);
  if (!width || !url.startsWith("/media/")) return url;
  return `${url}?w=${width}`;
}

export function PhotoPlaceholder({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="Нет фото" className={`flex items-center justify-center bg-foam text-muted ${className}`}>
      <svg viewBox="0 0 48 48" className="h-[clamp(1.25rem,32%,3.5rem)] w-[clamp(1.25rem,32%,3.5rem)]" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
        <rect x="7" y="11" width="34" height="26" rx="3" />
        <circle cx="18" cy="20" r="3" />
        <path d="M7 31.5 17 23l8 6 5-4 11 9" />
      </svg>
    </span>
  );
}
