import { put } from "@vercel/blob";
import { allow } from "./limit";

// Returns the stored picture's address, or null if there is no valid picture.
export async function savePicture(file: unknown, folder: string, userId: unknown): Promise<string | null> {
  if (!(file instanceof File) || !file.size || file.size > 2_000_000 || !(await allow(`picture:${userId}`, 10, 60))) return null;
  const b = Buffer.from(await file.arrayBuffer()), hex = b.subarray(0, 4).toString("hex");
  const ext = hex.startsWith("ffd8ff") ? "jpg" : hex === "89504e47" ? "png" : hex === "52494646" && b.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
  if (!ext) return null;
  try { return (await put(`${folder}/picture.${ext}`, b, { access: "public", addRandomSuffix: true })).url; }
  catch (e) { console.error("Picture upload", e); return null; }
}
