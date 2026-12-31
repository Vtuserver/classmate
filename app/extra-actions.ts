"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser, requireAdmin } from "@/lib/server";
import { allow } from "@/lib/limit";

const get = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const valid = (s: string) => /^[a-f0-9]{24}$/.test(s);
async function setup(f: FormData) {
  const u = await requireUser(), id = get(f, "id");
  return { u, _id: valid(id) ? new ObjectId(id) : null, db: (await mongo()).db };
}
const done = () => revalidatePath("/", "layout");

export async function leaveCommunity(f: FormData) {
  const { u, _id, db } = await setup(f);
  if (_id) await db.collection("communities").updateOne({ _id, ownerId: { $ne: u._id } }, { $pull: { members: u._id } as never });
  done();
}
export async function editCommunity(f: FormData) {
  const { u, _id, db } = await setup(f);
  if (_id) await db.collection("communities").updateOne(u.role === "admin" ? { _id } : { _id, ownerId: u._id },
    { $set: { description: get(f, "description").slice(0, 300), rules: get(f, "rules").slice(0, 500) } });
  done();
}
export async function saveResource(f: FormData) {
  const { u, _id, db } = await setup(f);
  if (_id) await db.collection("resources").updateOne({ _id }, get(f, "saved") ? { $pull: { savedBy: u._id } as never } : { $addToSet: { savedBy: u._id } });
  done();
}
export async function flag(f: FormData) {
  const { u, _id, db } = await setup(f), kind = get(f, "kind");
  if (!_id || !["messages", "resources"].includes(kind) || !(await allow(`flag:${u._id}`, 10, 60))) return;
  // A private message can only be reported by the person who received it
  const item = await db.collection(kind).findOne(kind === "messages" ? { _id, to: u._id } : { _id });
  if (item) await db.collection("flags").updateOne({ itemId: _id, reporterId: u._id },
    { $setOnInsert: { kind, text: item.body ?? `${item.title} ${item.link}`, media: item.media, createdAt: new Date() } }, { upsert: true });
  done();
}
export async function resolveFlag(f: FormData) {
  await requireAdmin();
  const { _id, db } = await setup(f);
  const x = _id && (await db.collection("flags").findOne({ _id }));
  if (!x) return;
  if (get(f, "act") === "remove") await db.collection(x.kind).deleteOne({ _id: x.itemId });
  await db.collection("flags").deleteMany(get(f, "act") === "remove" ? { itemId: x.itemId } : { _id: x._id });
  done();
}
