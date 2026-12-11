"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { reorderNomenclaturePhotosAction } from "@/actions/admin";
import { PhotoFrame } from "@/components/photo-frame";
import { captureFirstFrame } from "@/components/video-poster";
import { buttonClass, secondaryClass } from "@/components/styles";
import { galleryVideoLimit, maxVideoBytes } from "@/lib/photo-limits";

const listingPhotoLimit = 10;

type MediaImage = { id: string; path: string; kind?: string; posterPath?: string };
type Preview = { key: string; src: string };
type VideoPreview = Preview & { file: File; poster: File };

function videoExtension(file: File) {
  const name = file.name.toLowerCase();
  if (file.type === "video/mp4" || name.endsWith(".mp4")) return "mp4";
  if (file.type === "video/webm" || name.endsWith(".webm")) return "webm";
  return null;
}

export function PhotoField({
  images = [],
  disabled = false,
  orderable = false,
  nomenclatureId,
  limit = listingPhotoLimit,
}: {
  images?: MediaImage[];
  disabled?: boolean;
  orderable?: boolean;
  nomenclatureId?: string;
  limit?: number;
}) {
  if (orderable && !disabled) return <OrderedPhotos images={images} nomenclatureId={nomenclatureId} limit={limit} />;
  return <StaticPhotoField images={images} disabled={disabled} limit={limit} />;
}

function StaticPhotoField({
  images = [],
  disabled = false,
  limit,
}: {
  images?: MediaImage[];
  disabled?: boolean;
  limit: number;
}) {
  const [message, setMessage] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const [picked, setPicked] = useState<Preview[]>([]);
  const [videos, setVideos] = useState<VideoPreview[]>([]);
  const [pending, setPending] = useState<{ kind: "saved"; id: string } | { kind: "picked"; index: number } | { kind: "video"; index: number } | null>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  const videoUrls = useRef<string[]>([]);
  const kept = images.filter((image) => !removed.includes(image.id));
  const videoCount = kept.filter((image) => image.kind === "video").length + videos.length;
  const used = kept.length + picked.length + videos.length;
  const photoRoom = Math.max(0, limit - kept.length - videos.length);
  const videoRoom = Math.max(0, Math.min(limit - used, galleryVideoLimit - videoCount));
  const canAdd = !disabled && photoRoom > 0;
  const canAddVideo = !disabled && videoRoom > 0;

  useEffect(() => {
    return () => {
      for (const url of urls.current) URL.revokeObjectURL(url);
      for (const url of videoUrls.current) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    if (!pending) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPending(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  function confirmRemove() {
    if (!pending) return;
    if (pending.kind === "saved") setRemoved((current) => [...current, pending.id]);
    else if (pending.kind === "video") removeVideo(pending.index);
    else removePicked(pending.index);
    setPending(null);
  }

  function syncVideos(next: VideoPreview[]) {
    videoUrls.current = next.map((item) => item.src);
    setVideos(next);
    const videosInput = videoRef.current;
    const postersInput = posterRef.current;
    if (!videosInput || !postersInput) return;
    const files = new DataTransfer();
    const posters = new DataTransfer();
    for (const item of next) {
      files.items.add(item.file);
      posters.items.add(item.poster);
    }
    videosInput.files = files.files;
    postersInput.files = posters.files;
  }

  async function takeVideos(files: File[]) {
    if (files.length > videoRoom) {
      setMessage(
        videoCount >= galleryVideoLimit
          ? `Не больше ${galleryVideoLimit} видео`
          : videoRoom === 0
            ? `В галерее уже ${limit} файлов`
            : `Можно добавить ещё ${videoRoom} видео`,
      );
      return;
    }
    const added: VideoPreview[] = [];
    for (const file of files) {
      if (!videoExtension(file)) {
        setMessage("Нужно видео MP4 или WebM");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
      if (file.size > maxVideoBytes) {
        setMessage("Видео больше 100 МБ");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
      try {
        const poster = await captureFirstFrame(file);
        added.push({
          key: `${file.name}-${file.size}-${file.lastModified}`,
          file,
          poster,
          src: URL.createObjectURL(poster),
        });
      } catch {
        setMessage("Не удалось прочитать первый кадр");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
    }
    syncVideos([...videos, ...added]);
    setMessage("");
  }

  function removeVideo(index: number) {
    const next = videos.filter((_, videoIndex) => videoIndex !== index);
    const dropped = videos[index];
    if (dropped) URL.revokeObjectURL(dropped.src);
    syncVideos(next);
  }

  function showFiles(files: File[]) {
    for (const url of urls.current) URL.revokeObjectURL(url);
    const next = files.map((file, index) => ({
      key: `${index}-${file.name}-${file.size}-${file.lastModified}`,
      src: URL.createObjectURL(file),
    }));
    urls.current = next.map((item) => item.src);
    setPicked(next);
  }

  function removePicked(index: number) {
    const input = inputRef.current;
    if (!input) return;
    const next = new DataTransfer();
    [...(input.files ?? [])].forEach((file, fileIndex) => {
      if (fileIndex !== index) next.items.add(file);
    });
    input.files = next.files;
    showFiles([...next.files]);
  }

  return (
    <div className="text-sm">
      Фото
      {removed.map((id) => (
        <input key={id} type="hidden" name="removePhoto" value={id} />
      ))}
      <div className="mt-1 flex flex-wrap gap-2">
        {kept.map((image) => (
          <div key={image.id} className="relative h-20 w-20">
            <PhotoFrame path={image.kind === "video" ? image.posterPath : image.path} className="h-20 w-20 rounded-xl object-cover" />
            {image.kind === "video" ? <PlayMark /> : null}
            {disabled ? null : (
              <button
                type="button"
                aria-label="Удалить фото"
                onClick={() => setPending({ kind: "saved", id: image.id })}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-deep text-sm leading-none text-white"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {picked.map((image, index) => (
          <div key={image.key} className="relative h-20 w-20">
            <PhotoFrame path={image.src} className="h-20 w-20 rounded-xl object-cover" />
            <button
              type="button"
              aria-label="Убрать выбранное фото"
              onClick={() => setPending({ kind: "picked", index })}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-deep text-sm leading-none text-white"
            >
              ×
            </button>
          </div>
        ))}
        {videos.map((video, index) => (
          <div key={video.key} className="relative h-20 w-20">
            <PhotoFrame path={video.src} className="h-20 w-20 rounded-xl object-cover" />
            <PlayMark />
            <button
              type="button"
              aria-label="Убрать выбранное видео"
              onClick={() => setPending({ kind: "video", index })}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-deep text-sm leading-none text-white"
            >
              ×
            </button>
          </div>
        ))}
        {canAdd ? (
          <label className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dashed border-line bg-white text-muted hover:border-navy hover:text-navy">
            <input
              ref={inputRef}
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.currentTarget.files ?? [])];
                if (files.length > photoRoom) {
                  event.currentTarget.value = "";
                  showFiles([]);
                  setMessage(photoRoom === 1 ? "Можно добавить ещё 1 фото" : photoRoom === 0 ? `В галерее уже ${limit} файлов` : `Можно добавить ещё ${photoRoom} фото`);
                  return;
                }
                showFiles(files);
                setMessage("");
              }}
            />
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="sr-only">Добавить фото</span>
          </label>
        ) : null}
        {canAddVideo ? (
          <label className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dashed border-line bg-white text-muted hover:border-navy hover:text-navy">
            <input
              type="file"
              accept="video/mp4,video/webm,.mp4,.webm"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.currentTarget.files ?? [])];
                event.currentTarget.value = "";
                void takeVideos(files);
              }}
            />
            <VideoAddIcon />
            <span className="sr-only">Добавить видео</span>
          </label>
        ) : null}
      </div>
      <input ref={videoRef} name="videos" type="file" className="sr-only" tabIndex={-1} />
      <input ref={posterRef} name="videoPosters" type="file" className="sr-only" tabIndex={-1} />
      <span className="mt-1 block text-xs text-muted">
        До {limit} фото. JPEG, PNG или WebP, до 20 МБ. Видео MP4 или WebM, до 100 МБ, не больше {galleryVideoLimit}: в галерее плеер, превью — первый кадр
        {used > 0 ? `. Сейчас ${used} из ${limit}` : ""}
      </span>
      {message ? <span className="mt-1 block text-xs text-red-700">{message}</span> : null}
      {pending ? (
        <PhotoDeleteDialog
          saved={pending.kind === "saved"}
          onKeep={() => setPending(null)}
          onRemove={confirmRemove}
        />
      ) : null}
    </div>
  );
}

type SavedSlot = { kind: "saved"; id: string; path: string; media: "photo" | "video"; posterPath: string };
type NewPhotoSlot = { kind: "new"; media: "photo"; key: string; file: File; src: string };
type NewVideoSlot = { kind: "new"; media: "video"; key: string; file: File; poster: File; src: string };
type Slot = SavedSlot | NewPhotoSlot | NewVideoSlot;
type Drag = {
  key: string;
  path: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  drop: number;
};

function slotKey(slot: Slot) {
  return slot.kind === "saved" ? slot.id : slot.key;
}

function slotPreview(slot: Slot) {
  if (slot.kind === "saved") return slot.media === "video" ? slot.posterPath : slot.path;
  return slot.src;
}

function gapIndex(list: HTMLElement | null, x: number, y: number) {
  const nodes = [...(list?.querySelectorAll<HTMLElement>("[data-photo-slot]") ?? [])];
  if (nodes.length === 0) return 0;
  const rows: { items: { index: number; rect: DOMRect }[] }[] = [];
  nodes.forEach((node, index) => {
    const rect = node.getBoundingClientRect();
    const row = rows.find((item) => Math.abs(item.items[0].rect.top - rect.top) < 8);
    if (row) row.items.push({ index, rect });
    else rows.push({ items: [{ index, rect }] });
  });
  const row = rows.find((item) => y <= item.items[0].rect.bottom + 8) ?? rows[rows.length - 1];
  for (const item of row.items) {
    if (x < item.rect.left + item.rect.width / 2) return item.index;
  }
  return row.items[row.items.length - 1].index + 1;
}

function OrderedPhotos({
  images,
  nomenclatureId,
  limit,
}: {
  images: MediaImage[];
  nomenclatureId?: string;
  limit: number;
}) {
  const [message, setMessage] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const [slots, setSlots] = useState<Slot[]>(() =>
    images.map((image) => ({
      kind: "saved",
      id: image.id,
      path: image.path,
      media: image.kind === "video" ? "video" : "photo",
      posterPath: image.posterPath ?? "",
    })),
  );
  const [pending, setPending] = useState<{ kind: "saved"; id: string } | { kind: "new"; key: string } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const slotsRef = useRef(slots);
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const videoCount = slots.filter((slot) => slot.media === "video").length;
  const occupied = slots.filter((slot) => slot.kind === "saved" || slot.media === "video").length;
  const photoRoom = Math.max(0, limit - occupied);
  const videoRoom = Math.max(0, Math.min(limit - slots.length, galleryVideoLimit - videoCount));

  useEffect(() => {
    return () => {
      for (const slot of slots) if (slot.kind === "new") URL.revokeObjectURL(slot.src);
    };
    // Blob URLs live until the field unmounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!pending) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPending(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  function syncFiles(next: Slot[]) {
    const input = inputRef.current;
    const videos = videoRef.current;
    const posters = posterRef.current;
    if (!input || !videos || !posters) return;
    const photoTransfer = new DataTransfer();
    const videoTransfer = new DataTransfer();
    const posterTransfer = new DataTransfer();
    for (const slot of next) {
      if (slot.kind !== "new") continue;
      if (slot.media === "video") {
        videoTransfer.items.add(slot.file);
        posterTransfer.items.add(slot.poster);
      } else {
        photoTransfer.items.add(slot.file);
      }
    }
    input.files = photoTransfer.files;
    videos.files = videoTransfer.files;
    posters.files = posterTransfer.files;
  }

  function commit(next: Slot[]) {
    slotsRef.current = next;
    setSlots(next);
    syncFiles(next);
  }

  function savedIds(list: Slot[]) {
    return list.flatMap((slot) => (slot.kind === "saved" ? [slot.id] : []));
  }

  function persist(previous: Slot[], next: Slot[]) {
    if (!nomenclatureId) return;
    const ids = savedIds(next);
    if (ids.length < 2 || ids.join() === savedIds(previous).join()) return;
    void reorderNomenclaturePhotosAction(nomenclatureId, ids).then((result) => {
      if (result.error) setMessage(result.error);
    });
  }

  function rememberDrag(next: Drag | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>, index: number) {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    const tile = event.currentTarget;
    const slot = slotsRef.current[index];
    if (!slot) return;
    const photo = tile.querySelector("img, [role='img']") ?? tile;
    const rect = photo.getBoundingClientRect();
    const originX = event.clientX;
    const originY = event.clientY;
    function onMove(ev: PointerEvent) {
      const moved = Math.hypot(ev.clientX - originX, ev.clientY - originY) >= 4;
      if (!dragRef.current && !moved) return;
      rememberDrag({
        key: slotKey(slot),
        path: slotPreview(slot),
        x: ev.clientX,
        y: ev.clientY,
        offsetX: originX - rect.left,
        offsetY: originY - rect.top,
        width: rect.width,
        height: rect.height,
        drop: gapIndex(listRef.current, ev.clientX, ev.clientY),
      });
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      const current = dragRef.current;
      rememberDrag(null);
      if (!current) return;
      const source = slotsRef.current;
      const from = source.findIndex((item) => slotKey(item) === current.key);
      if (from < 0) return;
      const rest = source.filter((item) => slotKey(item) !== current.key);
      const at = Math.max(0, Math.min(current.drop, rest.length));
      const next = [...rest.slice(0, at), source[from], ...rest.slice(at)];
      commit(next);
      persist(source, next);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function confirmRemove() {
    if (!pending) return;
    if (pending.kind === "saved") {
      setRemoved((current) => [...current, pending.id]);
      commit(slots.filter((slot) => slot.kind !== "saved" || slot.id !== pending.id));
    } else {
      const slot = slots.find((item) => item.kind === "new" && item.key === pending.key);
      if (slot?.kind === "new") URL.revokeObjectURL(slot.src);
      commit(slots.filter((item) => item.kind !== "new" || item.key !== pending.key));
    }
    setPending(null);
  }

  function takeFiles(files: File[]) {
    if (files.length > photoRoom) {
      setMessage(photoRoom === 1 ? "Можно добавить ещё 1 фото" : photoRoom === 0 ? `В галерее уже ${limit} файлов` : `Можно добавить ещё ${photoRoom} фото`);
      return;
    }
    for (const slot of slots) if (slot.kind === "new" && slot.media === "photo") URL.revokeObjectURL(slot.src);
    const added: NewPhotoSlot[] = files.map((file, index) => ({
      kind: "new",
      media: "photo",
      key: `${index}-${file.name}-${file.size}-${file.lastModified}`,
      file,
      src: URL.createObjectURL(file),
    }));
    commit([...slots.filter((slot) => slot.kind === "saved" || slot.media === "video"), ...added]);
    setMessage("");
  }

  async function takeVideos(files: File[]) {
    if (files.length > videoRoom) {
      setMessage(
        videoCount >= galleryVideoLimit
          ? `Не больше ${galleryVideoLimit} видео`
          : videoRoom === 0
            ? `В галерее уже ${limit} файлов`
            : `Можно добавить ещё ${videoRoom} видео`,
      );
      return;
    }
    const added: NewVideoSlot[] = [];
    for (const file of files) {
      if (!videoExtension(file)) {
        setMessage("Нужно видео MP4 или WebM");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
      if (file.size > maxVideoBytes) {
        setMessage("Видео больше 100 МБ");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
      try {
        const poster = await captureFirstFrame(file);
        added.push({
          kind: "new",
          media: "video",
          key: `${file.name}-${file.size}-${file.lastModified}`,
          file,
          poster,
          src: URL.createObjectURL(poster),
        });
      } catch {
        setMessage("Не удалось прочитать первый кадр");
        for (const item of added) URL.revokeObjectURL(item.src);
        return;
      }
    }
    commit([...slots, ...added]);
    setMessage("");
  }

  let photoIndex = 0;
  let videoIndex = 0;
  const preview = drag ? slots.filter((slot) => slotKey(slot) !== drag.key) : slots;
  const cells: Array<{ kind: "slot"; slot: Slot } | { kind: "gap" }> = preview.map((slot) => ({ kind: "slot", slot }));
  if (drag) cells.splice(Math.max(0, Math.min(drag.drop, cells.length)), 0, { kind: "gap" });

  return (
    <div className="text-sm">
      Фото
      {removed.map((id) => (
        <input key={id} type="hidden" name="removePhoto" value={id} />
      ))}
      {slots.map((slot) => (
        <input
          key={slotKey(slot)}
          type="hidden"
          name="photoOrder"
          value={slot.kind === "saved" ? slot.id : slot.media === "video" ? `newvideo:${videoIndex++}` : `new:${photoIndex++}`}
        />
      ))}
      <input ref={videoRef} name="videos" type="file" className="sr-only" tabIndex={-1} />
      <input ref={posterRef} name="videoPosters" type="file" className="sr-only" tabIndex={-1} />
      <div ref={listRef} className="mt-1 flex flex-wrap items-start gap-2">
        {cells.map((cell, index) => {
          if (cell.kind === "gap") {
            return <div key="gap" className="h-20 w-20 shrink-0 rounded-xl border border-dashed border-line bg-foam" />;
          }
          const key = slotKey(cell.slot);
          const sourceIndex = slots.findIndex((slot) => slotKey(slot) === key);
          return (
            <div
              key={key}
              data-photo-slot=""
              onPointerDown={(event) => startDrag(event, sourceIndex)}
              className="relative h-20 w-20 touch-none cursor-grab select-none active:cursor-grabbing"
            >
              <PhotoFrame path={slotPreview(cell.slot)} className="h-20 w-20 rounded-xl object-cover" />
              {cell.slot.media === "video" ? <PlayMark /> : null}
              {index === 0 ? (
                <span className="absolute left-1 top-1 rounded-[6px] bg-deep/80 px-1 text-[10px] leading-4 text-white">Главное</span>
              ) : null}
              <button
                type="button"
                aria-label="Удалить фото"
                onClick={() => setPending(cell.slot.kind === "saved" ? { kind: "saved", id: cell.slot.id } : { kind: "new", key: cell.slot.key })}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-deep text-sm leading-none text-white"
              >
                ×
              </button>
            </div>
          );
        })}
        {photoRoom > 0 ? (
          <label className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dashed border-line bg-white text-muted hover:border-navy hover:text-navy">
            <input
              ref={inputRef}
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.currentTarget.files ?? [])];
                event.currentTarget.value = "";
                takeFiles(files);
              }}
            />
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="sr-only">Добавить фото</span>
          </label>
        ) : (
          <input ref={inputRef} name="photos" type="file" className="sr-only" tabIndex={-1} />
        )}
        {videoRoom > 0 ? (
          <label className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dashed border-line bg-white text-muted hover:border-navy hover:text-navy">
            <input
              type="file"
              accept="video/mp4,video/webm,.mp4,.webm"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.currentTarget.files ?? [])];
                event.currentTarget.value = "";
                void takeVideos(files);
              }}
            />
            <VideoAddIcon />
            <span className="sr-only">Добавить видео</span>
          </label>
        ) : null}
      </div>
      {drag ? (
        <div
          className="pointer-events-none fixed z-[70] overflow-hidden rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.28)]"
          style={{ left: drag.x - drag.offsetX, top: drag.y - drag.offsetY, width: drag.width, height: drag.height }}
        >
          <PhotoFrame path={drag.path} className="h-full w-full object-cover" />
        </div>
      ) : null}
      <span className="mt-1 block text-xs text-muted">
        Первое фото — главное. Перетащите снимок, чтобы изменить порядок. До {limit} фото, JPEG, PNG или WebP, до 20 МБ. Видео MP4 или WebM, до 100 МБ, не больше {galleryVideoLimit}: в галерее плеер, превью — первый кадр
        {slots.length > 0 ? `. Сейчас ${slots.length} из ${limit}` : ""}
      </span>
      {message ? <span className="mt-1 block text-xs text-red-700">{message}</span> : null}
      {pending ? (
        <PhotoDeleteDialog
          saved={pending.kind === "saved"}
          onKeep={() => setPending(null)}
          onRemove={confirmRemove}
        />
      ) : null}
    </div>
  );
}

function PlayMark() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-deep/80 text-white">
        <svg viewBox="0 0 24 24" className="ml-0.5 h-3.5 w-3.5" fill="currentColor" aria-hidden>
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </span>
  );
}

function VideoAddIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      <rect x="3" y="6" width="12" height="12" rx="2" />
      <path d="m15 10 6-3v10l-6-3z" />
    </svg>
  );
}

function PhotoDeleteDialog({ saved, onKeep, onRemove }: { saved: boolean; onKeep: () => void; onRemove: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-deep/40 p-4" onClick={onKeep}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-delete-title"
            className="w-full max-w-sm rounded-xl border border-line bg-white p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <p id="photo-delete-title" className="font-semibold text-deep">
              Удалить это фото?
            </p>
            <p className="mt-1 text-muted">
              {saved ? "Оно исчезнет после сохранения." : "Файл будет убран из выбранных."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={secondaryClass} onClick={onKeep}>
                Оставить
              </button>
              <button type="button" className={buttonClass} onClick={onRemove}>
                Удалить
              </button>
            </div>
          </div>
        </div>
  );
}

