import sharp from "sharp";
import { openMedia, readUpload, uploadType } from "@/lib/uploads";

const widths = new Set([480, 960, 1440]);

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await context.params;
  const key = parts.join("/");
  try {
    if (uploadType(key).startsWith("video/")) {
      const opened = await openMedia(key, request.headers.get("range"));
      return new Response(opened.body, { status: opened.status, headers: opened.headers });
    }
    const body = await readUpload(key);
    const width = Number(new URL(request.url).searchParams.get("w"));
    if (uploadType(parts.at(-1) ?? "").startsWith("image/") && widths.has(width)) {
      try {
        const output = await sharp(body).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
        return new Response(new Uint8Array(output), {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=86400",
          },
        });
      } catch {
        // The original file is still a valid picture when resize fails.
      }
    }
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": uploadType(parts.at(-1) ?? ""),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("Не найдено", { status: 404 });
  }
}
