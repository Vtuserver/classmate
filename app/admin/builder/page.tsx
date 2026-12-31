import { put, del } from "@vercel/blob";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server";
import { getBuilder, type Builder } from "@/lib/builder";
import { mongo } from "@/lib/server";
import { Submit } from "@/app/ui";

const fields = [["name", "Full name", 80], ["role", "Title, e.g. Founder and developer", 100], ["email", "Public email", 120], ["phone", "Phone or WhatsApp", 40], ["address", "Address", 200], ["website", "Website or social link (https://)", 200]] as const;

async function save(f: FormData) {
  "use server";
  await requireAdmin();
  const back = (m: string) => redirect(`/admin/builder?message=${m}`);
  const values: Record<string, string> = Object.fromEntries([...fields, ["bio", "", 1500] as const].map(([k, , max]) => [k, String(f.get(k) ?? "").trim().slice(0, max)]));
  if (values.website && !/^https:\/\//i.test(values.website)) back("The website must begin with https://");
  const old = await getBuilder(), file = f.get("photo");
  if (file instanceof File && file.size) {
    if (file.size > 2_000_000) back("The photo must be under 2 MB.");
    const b = Buffer.from(await file.arrayBuffer()), hex = b.subarray(0, 4).toString("hex");
    const ext = hex.startsWith("ffd8ff") ? "jpg" : hex === "89504e47" ? "png" : hex === "52494646" && b.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
    if (!ext) back("Use a JPG, PNG or WebP photo.");
    try { values.photo = (await put(`builder/photo.${ext}`, b, { access: "public", addRandomSuffix: true })).url; }
    catch (e) { console.error("Builder photo", e); back("Photo upload failed. Check the Blob store. Nothing was saved."); }
  } else if (f.get("removePhoto")) values.photo = "";
  await (await mongo()).db.collection<Builder>("site_content").updateOne({ _id: "builder" }, { $set: values }, { upsert: true });
  if (old?.photo && "photo" in values) await del(old.photo).catch(() => {});
  revalidatePath("/", "layout");
  back("Saved.");
}
export default async function Edit({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  await requireAdmin();
  const { message } = await searchParams, b = await getBuilder();
  return <form action={save} className="card"><h1>Edit About the Builder</h1>
    {message && <p role="status">{message}</p>}
    <p><small>Everything here is public, including to visitors who are not signed in. Leave a field blank to hide it.</small></p>
    {fields.map(([k, label, max]) => <label key={k}>{label}<input name={k} type={k === "email" ? "email" : k === "website" ? "url" : "text"} maxLength={max} defaultValue={b?.[k]} required={k === "name"} /></label>)}
    <label>About you<textarea name="bio" rows={7} maxLength={1500} defaultValue={b?.bio} /></label>
    {b?.photo && <p><img src={b.photo} alt="Current photo" width={120} /><br /><label><input type="checkbox" name="removePhoto" style={{ width: "auto" }} /> Remove photo</label></p>}
    <label>Your picture (under 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
    <Submit>Save</Submit> <a href="/builder">View page</a></form>;
}
