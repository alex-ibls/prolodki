export function mediaUrl(path: string) {
  if (path.startsWith("blob:") || path.startsWith("data:") || path.startsWith("/") || path.startsWith("http")) return path;
  return `/media/${path}`;
}

export function coverPath(image?: { path?: string | null; kind?: string | null; posterPath?: string | null } | null) {
  if (!image) return undefined;
  if (image.kind === "video") return image.posterPath || undefined;
  return image.path || undefined;
}
