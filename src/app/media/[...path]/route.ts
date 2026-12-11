import { openMedia, readUpload, uploadType } from "@/lib/uploads";

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await context.params;
  const key = parts.join("/");
  try {
    if (uploadType(key).startsWith("video/")) {
      const opened = await openMedia(key, request.headers.get("range"));
      return new Response(opened.body, { status: opened.status, headers: opened.headers });
    }
    const body = await readUpload(key);
    return new Response(body, {
      headers: {
        "Content-Type": uploadType(parts.at(-1) ?? ""),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("Не найдено", { status: 404 });
  }
}
