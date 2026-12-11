import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { listingImages, listings, nomenclatureImages } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { preparePlatformPhoto } from "@/lib/prepare-photo";
import { galleryVideoLimit, nomenclaturePhotoLimit } from "@/lib/photo-limits";
import { assertPhotoRoom, deleteStored, photoFiles, removedPhotoIds, savePhoto, savePhotoBytes, saveVideo, videoFiles } from "@/lib/uploads";

export async function attachNomenclaturePhotos(nomenclatureId: string, formData: FormData) {
  const removed = await takeNomenclaturePhotos(nomenclatureId, removedPhotoIds(formData));
  const files = photoFiles(formData, nomenclaturePhotoLimit);
  const clips = videoFiles(formData);
  const insertedPhotoIds: string[] = [];
  const insertedVideoIds: string[] = [];
  if (files.length > 0 || clips.length > 0) {
    const current = await db
      .select({ id: nomenclatureImages.id, kind: nomenclatureImages.kind })
      .from(nomenclatureImages)
      .where(eq(nomenclatureImages.nomenclatureId, nomenclatureId));
    assertPhotoRoom(current.length, files.length + clips.length, nomenclaturePhotoLimit);
    const videosNow = current.filter((row) => row.kind === "video").length;
    if (videosNow + clips.length > galleryVideoLimit) throw new DomainError(`Не больше ${galleryVideoLimit} видео`);
    const [last] = await db
      .select({ sort: nomenclatureImages.sort })
      .from(nomenclatureImages)
      .where(eq(nomenclatureImages.nomenclatureId, nomenclatureId))
      .orderBy(desc(nomenclatureImages.sort))
      .limit(1);
    let sort = (last?.sort ?? -1) + 1;
    const folder = nomenclatureIdFolder(nomenclatureId);
    for (const file of files) {
      const stored = await savePhoto(folder, file);
      if (!stored) continue;
      const [created] = await db.insert(nomenclatureImages).values({ nomenclatureId, path: stored, sort }).returning({ id: nomenclatureImages.id });
      insertedPhotoIds.push(created.id);
      sort += 1;
    }
    for (const clip of clips) {
      const poster = await savePhoto(folder, clip.poster);
      const stored = await saveVideo(folder, clip.file);
      if (!poster || !stored) continue;
      const [created] = await db
        .insert(nomenclatureImages)
        .values({ nomenclatureId, path: stored, posterPath: poster, kind: "video", sort })
        .returning({ id: nomenclatureImages.id });
      insertedVideoIds.push(created.id);
      sort += 1;
    }
  }
  await applyNomenclaturePhotoOrder(nomenclatureId, formData.getAll("photoOrder").map(String), insertedPhotoIds, insertedVideoIds);
  await mirrorNomenclaturePhotos(nomenclatureId);
  for (const path of removed) await releaseStoredPhoto(path);
}

export async function reorderNomenclaturePhotos(nomenclatureId: string, ids: string[]) {
  if (ids.length === 0) return;
  await applyNomenclaturePhotoOrder(nomenclatureId, ids, [], []);
  await mirrorNomenclaturePhotos(nomenclatureId);
}

async function applyNomenclaturePhotoOrder(
  nomenclatureId: string,
  tokens: string[],
  insertedPhotoIds: string[],
  insertedVideoIds: string[],
) {
  if (tokens.length === 0) return;
  const current = await db
    .select({ id: nomenclatureImages.id })
    .from(nomenclatureImages)
    .where(eq(nomenclatureImages.nomenclatureId, nomenclatureId))
    .orderBy(asc(nomenclatureImages.sort));
  const known = new Set(current.map((row) => row.id));
  const ranked: string[] = [];
  for (const token of tokens) {
    const index = Number(token.slice(token.startsWith("newvideo:") ? 9 : 4));
    const id = token.startsWith("newvideo:")
      ? Number.isInteger(index) && index >= 0
        ? insertedVideoIds[index]
        : undefined
      : token.startsWith("new:")
        ? Number.isInteger(index) && index >= 0
          ? insertedPhotoIds[index]
          : undefined
        : token;
    if (!id || !known.has(id) || ranked.includes(id)) continue;
    ranked.push(id);
  }
  for (const row of current) if (!ranked.includes(row.id)) ranked.push(row.id);
  for (let sort = 0; sort < ranked.length; sort += 1) {
    await db
      .update(nomenclatureImages)
      .set({ sort })
      .where(and(eq(nomenclatureImages.id, ranked[sort]), eq(nomenclatureImages.nomenclatureId, nomenclatureId)));
  }
}

async function takeNomenclaturePhotos(nomenclatureId: string, ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(nomenclatureImages)
    .where(and(eq(nomenclatureImages.nomenclatureId, nomenclatureId), inArray(nomenclatureImages.id, ids)));
  if (rows.length === 0) return [];
  await db
    .delete(nomenclatureImages)
    .where(and(eq(nomenclatureImages.nomenclatureId, nomenclatureId), inArray(nomenclatureImages.id, rows.map((row) => row.id))));
  return rows.flatMap((row) => [row.path, row.posterPath].filter(Boolean));
}

export async function releaseStoredPhoto(path: string) {
  if (!path) return;
  const [nomenclature] = await db
    .select({ id: nomenclatureImages.id })
    .from(nomenclatureImages)
    .where(or(eq(nomenclatureImages.path, path), eq(nomenclatureImages.posterPath, path)))
    .limit(1);
  if (nomenclature) return;
  const [listing] = await db
    .select({ id: listingImages.id })
    .from(listingImages)
    .where(or(eq(listingImages.path, path), eq(listingImages.posterPath, path)))
    .limit(1);
  if (listing) return;
  try {
    await deleteStored(path);
  } catch {
    // Файла в хранилище уже нет.
  }
}

export async function replaceNomenclaturePhotos(nomenclatureId: string, files: Buffer[]) {
  if (files.length > nomenclaturePhotoLimit) throw new DomainError(`У товара не больше ${nomenclaturePhotoLimit} фото`);
  const current = await db
    .select()
    .from(nomenclatureImages)
    .where(eq(nomenclatureImages.nomenclatureId, nomenclatureId));
  await db.delete(nomenclatureImages).where(eq(nomenclatureImages.nomenclatureId, nomenclatureId));
  for (const photo of current) {
    try {
      await deleteStored(photo.path);
    } catch {
      // Старый файл в хранилище не мешает новой карточке.
    }
  }
  let sort = 0;
  for (const file of files) {
    const stored = await savePhotoBytes(nomenclatureIdFolder(nomenclatureId), await preparePlatformPhoto(file));
    await db.insert(nomenclatureImages).values({ nomenclatureId, path: stored, sort });
    sort += 1;
  }
  await mirrorNomenclaturePhotos(nomenclatureId);
}

function nomenclatureIdFolder(nomenclatureId: string) {
  return `nomenclature/${nomenclatureId}`;
}

async function mirrorNomenclaturePhotos(nomenclatureId: string) {
  const listing = await db.query.listings.findFirst({
    where: eq(listings.nomenclatureId, nomenclatureId),
  });
  if (!listing) return;
  const photos = await db
    .select()
    .from(nomenclatureImages)
    .where(eq(nomenclatureImages.nomenclatureId, nomenclatureId))
    .orderBy(asc(nomenclatureImages.sort));
  await db.delete(listingImages).where(eq(listingImages.listingId, listing.id));
  if (photos.length === 0) return;
  await db.insert(listingImages).values(
    photos.map((photo) => ({
      listingId: listing.id,
      path: photo.path,
      sort: photo.sort,
      kind: photo.kind,
      posterPath: photo.posterPath,
    })),
  );
}
