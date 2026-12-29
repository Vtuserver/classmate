"use server";
import { put, del } from "@vercel/blob";
import { redirect } from "next/navigation";
import { mongo, requireUser } from "@/lib/server";
import { allow } from "@/lib/limit";

export async function uploadPhoto(f: FormData) {
  const u = await requireUser(), file = f.get("photo");
  const back = (m: string) => redirect(`/profile/${u._id}?message=${m}`);
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) back("Photo uploads are not set up yet.");
  if (!(file instanceof File) || !file.size || file.size > 2_000_000 || !(await allow(`photo:${u._id}`, 5, 60))) return back("Choose an image under 2 MB (5 uploads an hour).");
  // Check the file's real contents, not the type the browser claims
  const b = Buffer.from(await file.arrayBuffer()), hex = b.subarray(0, 4).toString("hex");
  const ext = hex.startsWith("ffd8ff") ? "jpg" : hex === "89504e47" ? "png" : hex === "52494646" && b.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
  if (!ext) return back("Use a JPG, PNG or WebP image.");
  const blob = await put(`avatars/${u._id}.${ext}`, b, { access: "public", addRandomSuffix: true });
  await (await mongo()).db.collection("users").updateOne({ _id: u._id }, { $set: { photo: blob.url } });
  if (u.photo) await del(u.photo).catch(() => {});
  back("Photo updated.");
}
