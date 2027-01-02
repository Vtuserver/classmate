import { stickers } from "./stickers";
export type Item = { url: string; kind: "image" | "video" | "audio" | "file" | "sticker" };

// Accepts only files this user uploaded to this app's own Blob store.
export function readMedia(f: FormData, userId: unknown): Item[] {
  const store = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3]?.toLowerCase();
  return f.getAll("media").slice(0, 4).flatMap((raw) => {
    try {
      const { url, kind } = JSON.parse(String(raw));
      if (kind === "sticker") return Object.hasOwn(stickers, String(url).replace("sticker:", "")) ? [{ url: String(url), kind }] : [];
      const x = new URL(url);
      const ok = store && x.protocol === "https:" && x.hostname === `${store}.public.blob.vercel-storage.com` && x.pathname.startsWith(`/u/${userId}/`);
      return ok && ["image", "video", "audio", "file"].includes(kind) ? [{ url: x.href, kind }] : [];
    } catch { return []; }
  });
}
