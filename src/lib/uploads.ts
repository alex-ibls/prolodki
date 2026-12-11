import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createReadStream } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { DomainError } from "@/lib/errors";
import { galleryVideoLimit, listingPhotoLimit, maxVideoBytes } from "@/lib/photo-limits";
import { preparePlatformPhoto } from "@/lib/prepare-photo";

const root = path.join(process.cwd(), "uploads");
export const maxPhotoBytes = 20 * 1024 * 1024;
export const maxPhotos = listingPhotoLimit;

const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

let client: S3Client | null = null;

export function s3Configured() {
  return Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);
}

function s3() {
  if (!s3Configured()) throw new DomainError("Хранилище фото не настроено");
  if (!client) {
    client = new S3Client({
      region: process.env.S3_REGION || "us-east-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
    });
  }
  return client;
}

function bucket() {
  const name = process.env.S3_BUCKET;
  if (!name) throw new DomainError("Хранилище фото не настроено");
  return name;
}

function safeKey(relativePath: string) {
  const key = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!key || key.includes("..")) throw new DomainError("Некорректный путь");
  return key;
}

export async function savePhotoBytes(folder: string, body: Buffer) {
  const key = safeKey(`${folder}/${crypto.randomUUID()}.webp`);
  await s3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: body,
      ContentType: "image/webp",
      CacheControl: "public, max-age=86400",
    }),
  );
  return key;
}

export async function deleteStored(relativePath: string) {
  if (!s3Configured()) return;
  const key = safeKey(relativePath);
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

export async function savePhoto(folder: string, file: File) {
  if (file.size === 0) return null;
  if (file.size > maxPhotoBytes) throw new DomainError("Файл больше 20 МБ");
  if (!types[file.type]) throw new DomainError("Нужна картинка JPEG, PNG или WebP");
  const prepared = await preparePlatformPhoto(Buffer.from(await file.arrayBuffer()));
  return savePhotoBytes(folder, prepared);
}

export async function saveListingImage(listingId: string, file: File) {
  return savePhoto(`listings/${listingId}`, file);
}

function videoExtension(file: File) {
  const name = file.name.toLowerCase();
  if (file.type === "video/mp4" || name.endsWith(".mp4")) return "mp4";
  if (file.type === "video/webm" || name.endsWith(".webm")) return "webm";
  return null;
}

export async function saveVideo(folder: string, file: File) {
  if (file.size === 0) return null;
  if (file.size > maxVideoBytes) throw new DomainError("Видео больше 100 МБ");
  const ext = videoExtension(file);
  if (!ext) throw new DomainError("Нужно видео MP4 или WebM");
  const key = safeKey(`${folder}/${crypto.randomUUID()}.${ext}`);
  await s3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: ext === "webm" ? "video/webm" : "video/mp4",
      CacheControl: "public, max-age=86400",
    }),
  );
  return key;
}

export async function writeUpload(relativePath: string, body: string | Buffer) {
  const absolute = path.join(root, relativePath);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, body);
  return relativePath.split(path.sep).join("/");
}

export async function readUpload(relativePath: string) {
  const key = safeKey(relativePath);
  if (s3Configured()) {
    try {
      const object = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
      if (object.Body) return Buffer.from(await object.Body.transformToByteArray());
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name !== "NoSuchKey" && name !== "NotFound") throw error;
    }
  }
  const absolute = path.resolve(root, key);
  if (!absolute.startsWith(root + path.sep)) throw new DomainError("Некорректный путь");
  return readFile(absolute);
}

export function uploadType(filePath: string) {
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".webp")) return "image/webp";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  if (filePath.endsWith(".mp4")) return "video/mp4";
  if (filePath.endsWith(".webm")) return "video/webm";
  return "image/jpeg";
}

export async function openMedia(relativePath: string, rangeHeader: string | null) {
  const key = safeKey(relativePath);
  const type = uploadType(key);
  if (s3Configured()) return openS3(key, type, rangeHeader);
  return openLocal(key, type, rangeHeader);
}

async function openS3(key: string, type: string, rangeHeader: string | null) {
  try {
    const object = await s3().send(
      new GetObjectCommand({
        Bucket: bucket(),
        Key: key,
        Range: rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader) ? rangeHeader : undefined,
      }),
    );
    const body = object.Body?.transformToWebStream();
    if (!body) throw new DomainError("Не найдено");
    const status = object.ContentRange ? 206 : 200;
    const headers: Record<string, string> = {
      "Content-Type": type,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=86400",
    };
    if (object.ContentLength != null) headers["Content-Length"] = String(object.ContentLength);
    if (object.ContentRange) headers["Content-Range"] = object.ContentRange;
    return { status, body, headers };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    const status =
      typeof error === "object" && error && "$metadata" in error
        ? Number((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode)
        : 0;
    if (name === "NoSuchKey" || name === "NotFound" || status === 404) throw new DomainError("Не найдено");
    if (status === 416) return unsatisfiable(type);
    throw error;
  }
}

async function openLocal(key: string, type: string, rangeHeader: string | null) {
  const absolute = path.resolve(root, key);
  if (!absolute.startsWith(root + path.sep)) throw new DomainError("Некорректный путь");
  let size = 0;
  try {
    size = (await stat(absolute)).size;
  } catch {
    throw new DomainError("Не найдено");
  }
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
  };
  if (!rangeHeader) {
    headers["Content-Length"] = String(size);
    return { status: 200, body: Readable.toWeb(createReadStream(absolute)) as ReadableStream, headers };
  }
  const span = byteRange(rangeHeader, size);
  if (!span) return unsatisfiable(type, size);
  headers["Content-Length"] = String(span.end - span.start + 1);
  headers["Content-Range"] = `bytes ${span.start}-${span.end}/${size}`;
  return {
    status: 206,
    body: Readable.toWeb(createReadStream(absolute, { start: span.start, end: span.end })) as ReadableStream,
    headers,
  };
}

function unsatisfiable(type: string, size = 0) {
  return {
    status: 416,
    body: null as ReadableStream | null,
    headers: {
      "Content-Type": type,
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes */${size}`,
    },
  };
}

function byteRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || size <= 0) return null;
  const startRaw = match[1];
  const endRaw = match[2];
  let start = startRaw ? Number(startRaw) : Number.NaN;
  let end = endRaw ? Number(endRaw) : Number.NaN;
  if (Number.isNaN(start)) {
    if (Number.isNaN(end)) return null;
    start = Math.max(0, size - end);
    end = size - 1;
  } else if (Number.isNaN(end) || end >= size) {
    end = size - 1;
  }
  if (start >= size || start > end) return null;
  return { start, end };
}

export function photoFiles(formData: FormData, limit = maxPhotos) {
  const files = formData
    .getAll("photos")
    .filter((file): file is File => file instanceof File && file.size > 0);
  if (files.length > limit) throw new DomainError(`За один раз можно выбрать не больше ${limit} фото`);
  return files;
}

export function videoFiles(formData: FormData) {
  const files = formData.getAll("videos").filter((file): file is File => file instanceof File && file.size > 0);
  const posters = formData.getAll("videoPosters").filter((file): file is File => file instanceof File && file.size > 0);
  if (files.length !== posters.length) throw new DomainError("Не удалось сохранить превью видео");
  if (files.length > galleryVideoLimit) throw new DomainError(`Не больше ${galleryVideoLimit} видео`);
  return files.map((file, index) => ({ file, poster: posters[index] }));
}

export function removedPhotoIds(formData: FormData) {
  return [...new Set(formData.getAll("removePhoto").map((value) => String(value).trim()).filter(Boolean))];
}

export function assertPhotoRoom(existing: number, incoming: number, limit = maxPhotos) {
  if (existing + incoming <= limit) return;
  const room = Math.max(0, limit - existing);
  if (room === 0) throw new DomainError(`У товара уже ${limit} фото`);
  throw new DomainError(room === 1 ? "Можно добавить ещё 1 фото" : `Можно добавить ещё ${room} фото`);
}
