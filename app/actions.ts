"use server";
import { readMedia } from "@/lib/media";
import { notify } from "@/lib/notify";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mongo, signIn, requireUser, paystack } from "@/lib/server";
import { allow, clearLimit, clientIp } from "@/lib/limit";

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

export async function register(f: FormData) {
  const name = text(f, "name", 80), email = text(f, "email", 200).toLowerCase(), pw = String(f.get("password"));
  if (!name || !email.includes("@") || pw.length < 8 || pw.length > 72) redirect("/?error=Check your details (password: 8 to 72 characters)");
  if (!(await allow(`register:${await clientIp()}`, 20, 60))) redirect("/?error=Too many sign-ups from this network. Try again in an hour.");
  const { db } = await mongo();
  let id: string;
  try {
    id = (await db.collection("users").insertOne({ name, email, university: text(f, "university", 120), password: await bcrypt.hash(pw, 12), createdAt: new Date() })).insertedId.toString();
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    redirect("/?error=That email is already registered");
  }
  await signIn(id);
  redirect("/");
}
export async function login(f: FormData) {
  const email = text(f, "email", 200).toLowerCase(), ip = await clientIp(), pair = `login:${email}:${ip}`;
  // Per network, per account and network, and per account across all networks
  if (!(await allow(`login-ip:${ip}`, 100, 15)) || !(await allow(pair, 5, 15)) || !(await allow(`login-email:${email}`, 50, 15)))
    redirect("/?error=Too many attempts. Wait 15 minutes and try again.");
  const { db } = await mongo();
  const u = await db.collection("users").findOne({ email });
  if (!u || !(await bcrypt.compare(String(f.get("password")), u.password))) redirect("/?error=Wrong email or password");
  if (u.suspended) redirect("/?error=This account is suspended. Contact the administrator.");
  await clearLimit(pair);
  await signIn(u._id.toString());
  redirect("/");
}
export async function logout() {
  // Stop alerts going to this account once it logs out, which matters on shared phones
  const u = await requireUser();
  await (await mongo()).db.collection("push_subscriptions").deleteMany({ userId: u._id });
  (await cookies()).delete("session");
  redirect("/");
}
export async function createPost(f: FormData) {
  const u = await requireUser(), body = text(f, "body", 2000), cid = text(f, "communityId", 24);
  if (cid && !(await isMember(cid, u._id))) return;
  const media = readMedia(f, u._id);
  if (body || media.length) await (await mongo()).db.collection("posts").insertOne({ body, media, communityId: cid ? new ObjectId(cid) : null, authorId: u._id, author: u.name, likes: [], comments: [], createdAt: new Date() });
  revalidatePath("/", "layout");
}
export async function toggleLike(f: FormData) {
  const u = await requireUser();
  await (await mongo()).db.collection("posts").updateOne({ _id: new ObjectId(text(f, "id", 24)) },
    [{ $set: { likes: { $cond: [{ $in: [u._id, "$likes"] }, { $setDifference: ["$likes", [u._id]] }, { $concatArrays: ["$likes", [u._id]] }] } } }]);
  const liked = await (await mongo()).db.collection("posts").findOne({ _id: new ObjectId(text(f, "id", 24)), likes: u._id });
  if (liked) await notify(liked.authorId, u as never, "liked your post", `/post/${liked._id}`, `like:${liked._id}:${u._id}`);
  revalidatePath("/");
}
export async function comment(f: FormData) {
  const u = await requireUser(), body = text(f, "body", 500);
  const post = await (await mongo()).db.collection("posts").findOne({ _id: new ObjectId(text(f, "id", 24)) });
  if (!post || (post.communityId && !(await isMember(String(post.communityId), u._id)))) return;
  if (body) await (await mongo()).db.collection<{ comments: object[] }>("posts").updateOne(
    { _id: new ObjectId(text(f, "id", 24)) }, { $push: { comments: { author: u.name, authorId: u._id, body } } });
  if (body) await notify(post.authorId, u as never, "commented on your post", `/post/${post._id}`);
  revalidatePath("/", "layout");
}
export async function createCommunity(f: FormData) {
  const u = await requireUser(), name = text(f, "name", 80);
  if (name) await (await mongo()).db.collection("communities").updateOne({ name },
    { $setOnInsert: { name, description: text(f, "description", 300), rules: text(f, "rules", 500), ownerId: u._id, members: [u._id] } }, { upsert: true });
  revalidatePath("/communities");
}
export async function joinCommunity(f: FormData) {
  const u = await requireUser();
  await (await mongo()).db.collection("communities").updateOne({ _id: new ObjectId(text(f, "id", 24)), banned: { $ne: u._id } }, { $addToSet: { members: u._id } });
  revalidatePath("/", "layout");
}
export async function upgrade(f: FormData) {
  const u = await requireUser(), { db } = await mongo();
  const plan = await db.collection<{ _id: string; price: number; months: number }>("subscription_plans").findOne({ _id: text(f, "plan", 20) });
  if (!plan) redirect("/billing?error=Plan not found");
  const reference = `cm_${randomUUID()}`;
  await db.collection("payments").insertOne({ reference, userId: u._id, amount: plan.price, months: plan.months, status: "pending", createdAt: new Date() });
  let url: string;
  try {
    url = (await paystack("/transaction/initialize", { email: u.email, amount: plan.price * 100, currency: "NGN", reference, callback_url: `${process.env.APP_URL}/billing` })).authorization_url;
  } catch {
    redirect("/billing?error=Payment could not start. You have not been charged.");
  }
  redirect(url);
}

async function isMember(communityId: string, userId: ObjectId) {
  return !!(await (await mongo()).db.collection("communities").findOne({ _id: new ObjectId(communityId), members: userId }));
}
// Only the community owner or a platform admin may moderate.
async function moderated(communityId: ObjectId) {
  const u = await requireUser();
  const c = await (await mongo()).db.collection("communities").findOne({ _id: communityId });
  return c && (u.role === "admin" || String(c.ownerId) === String(u._id)) ? c : null;
}
export async function deletePost(f: FormData) {
  const { db } = await mongo();
  const post = await db.collection("posts").findOne({ _id: new ObjectId(text(f, "id", 24)) });
  if (post?.communityId && (await moderated(post.communityId))) await db.collection("posts").deleteOne({ _id: post._id });
  revalidatePath("/", "layout");
}
export async function removeMember(f: FormData) {
  const c = await moderated(new ObjectId(text(f, "communityId", 24))), member = new ObjectId(text(f, "userId", 24));
  if (c && String(member) !== String(c.ownerId)) await (await mongo()).db.collection<{ members: ObjectId[]; banned: ObjectId[] }>("communities")
    .updateOne({ _id: c._id }, { $pull: { members: member }, $addToSet: { banned: member } });
  revalidatePath("/", "layout");
}
