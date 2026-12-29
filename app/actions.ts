"use server";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mongo, signIn, requireUser, paystack } from "@/lib/server";

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

export async function register(f: FormData) {
  const name = text(f, "name", 80), email = text(f, "email", 200).toLowerCase(), pw = String(f.get("password"));
  if (!name || !email.includes("@") || pw.length < 8 || pw.length > 72) redirect("/?error=Check your details (password: 8 to 72 characters)");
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
  const { db } = await mongo();
  const u = await db.collection("users").findOne({ email: text(f, "email", 200).toLowerCase() });
  if (!u || !(await bcrypt.compare(String(f.get("password")), u.password))) redirect("/?error=Wrong email or password");
  await signIn(u._id.toString());
  redirect("/");
}
export async function logout() {
  (await cookies()).delete("session");
  redirect("/");
}
export async function createPost(f: FormData) {
  const u = await requireUser(), body = text(f, "body", 2000);
  if (body) await (await mongo()).db.collection("posts").insertOne({ body, authorId: u._id, author: u.name, likes: [], comments: [], createdAt: new Date() });
  revalidatePath("/");
}
export async function toggleLike(f: FormData) {
  const u = await requireUser();
  await (await mongo()).db.collection("posts").updateOne({ _id: new ObjectId(text(f, "id", 24)) },
    [{ $set: { likes: { $cond: [{ $in: [u._id, "$likes"] }, { $setDifference: ["$likes", [u._id]] }, { $concatArrays: ["$likes", [u._id]] }] } } }]);
  revalidatePath("/");
}
export async function comment(f: FormData) {
  const u = await requireUser(), body = text(f, "body", 500);
  if (body) await (await mongo()).db.collection<{ comments: object[] }>("posts").updateOne(
    { _id: new ObjectId(text(f, "id", 24)) }, { $push: { comments: { author: u.name, body } } });
  revalidatePath("/");
}
export async function createCommunity(f: FormData) {
  const u = await requireUser(), name = text(f, "name", 80);
  if (name) await (await mongo()).db.collection("communities").updateOne({ name },
    { $setOnInsert: { name, description: text(f, "description", 300), ownerId: u._id, members: [u._id] } }, { upsert: true });
  revalidatePath("/communities");
}
export async function joinCommunity(f: FormData) {
  const u = await requireUser();
  await (await mongo()).db.collection("communities").updateOne({ _id: new ObjectId(text(f, "id", 24)) }, { $addToSet: { members: u._id } });
  revalidatePath("/communities");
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
