"use server";
import { notify } from "@/lib/notify";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

async function load(f: FormData) {
  const u = await requireUser(), id = String(f.get("id"));
  const { db } = await mongo();
  const post = ObjectId.isValid(id) ? await db.collection("posts").findOne({ _id: new ObjectId(id) }) : null;
  const canWrite = !!post && (!post.communityId || !!(await db.collection("communities").findOne({ _id: post.communityId, members: u._id })));
  return { u, post, canWrite, posts: db.collection("posts") };
}
const done = () => revalidatePath("/", "layout");

export async function editPost(f: FormData) {
  const { u, post, canWrite, posts } = await load(f), body = String(f.get("body") ?? "").trim().slice(0, 2000);
  if (post && canWrite && body) await posts.updateOne({ _id: post._id, authorId: u._id }, { $set: { body, editedAt: new Date() } });
  done();
}
export async function deleteOwn(f: FormData) {
  const { u, post, posts } = await load(f);
  if (post) await posts.deleteOne({ _id: post._id, authorId: u._id });
  done();
}
export async function toggleSave(f: FormData) {
  const { u, post, posts } = await load(f);
  if (!post) return;
  const saved = (post.savedBy ?? []).some((x: ObjectId) => String(x) === String(u._id));
  await posts.updateOne({ _id: post._id }, saved ? { $pull: { savedBy: u._id } as never } : { $addToSet: { savedBy: u._id } });
  done();
}
export async function reply(f: FormData) {
  const { u, post, canWrite, posts } = await load(f);
  const to = Number(f.get("to")), body = String(f.get("body") ?? "").trim().slice(0, 500);
  // Comments are only ever appended, so a comment's position identifies it
  if (post && canWrite && body && Number.isInteger(to) && post.comments[to]) {
    await posts.updateOne({ _id: post._id }, { $push: { replies: { to, author: u.name, body } } as never });
    const target = post.comments[to].authorId;
    await notify(target ?? post.authorId, u as never, target ? "replied to your comment" : "replied on your post", `/post/${post._id}`);
  }
  done();
}
