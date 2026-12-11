import { DomainError } from "@/lib/errors";

export const reviewVideoLimit = 8;

export type ReviewVideo = {
  href: string;
  embed: string;
  host: "vk" | "rutube";
};

function vk(oid: string, id: string): ReviewVideo {
  return {
    href: `https://vk.com/video${oid}_${id}`,
    embed: `https://vk.com/video_ext.php?oid=${oid}&id=${id}&hd=2`,
    host: "vk",
  };
}

function rutube(id: string): ReviewVideo {
  return {
    href: `https://rutube.ru/video/${id}/`,
    embed: `https://rutube.ru/play/embed/${id}`,
    host: "rutube",
  };
}

export function parseReviewUrl(raw: string): ReviewVideo | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  if (host === "vk.com" || host === "vk.ru" || host === "vkvideo.ru") {
    if (url.pathname.includes("video_ext")) {
      const oid = url.searchParams.get("oid") ?? "";
      const id = url.searchParams.get("id") ?? "";
      if (/^-?\d+$/.test(oid) && /^\d+$/.test(id)) return vk(oid, id);
      return null;
    }
    const match = url.pathname.match(/\/video(-?\d+)_(\d+)/);
    if (!match) return null;
    return vk(match[1], match[2]);
  }
  if (host === "rutube.ru") {
    const match = url.pathname.match(/\/(?:video|play\/embed)(?:\/private)?\/([a-fA-F0-9]{32})/);
    if (!match) return null;
    return rutube(match[1].toLowerCase());
  }
  return null;
}

export function readReviewVideos(formData: FormData) {
  const raw = formData
    .getAll("reviewVideo")
    .map((value) => String(value).trim())
    .filter(Boolean);
  if (raw.length > reviewVideoLimit) throw new DomainError(`Не больше ${reviewVideoLimit} обзоров`);
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const value of raw) {
    const video = parseReviewUrl(value);
    if (!video) throw new DomainError("Обзор — только ссылка VK Видео или Rutube");
    if (seen.has(video.href)) continue;
    seen.add(video.href);
    urls.push(video.href);
  }
  return urls.join("\n");
}

export function reviewList(stored: string) {
  const videos: ReviewVideo[] = [];
  for (const line of stored.split("\n")) {
    const video = parseReviewUrl(line);
    if (video) videos.push(video);
  }
  return videos;
}
