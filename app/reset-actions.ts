"use server";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { mongo } from "@/lib/server";
import { allow, clientIp } from "@/lib/limit";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
async function resets() {
  const col = (await mongo()).db.collection<{ _id: string; userId: ObjectId; expiresAt: Date }>("password_resets");
  await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  return col;
}
export async function requestReset(f: FormData) {
  const email = String(f.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  await mongo();
  const { GMAIL_USER, GMAIL_APP_PASSWORD, APP_URL } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !APP_URL) redirect("/forgot-password?message=Password reset is not set up yet.");
  if (!(await allow(`reset-ip:${await clientIp()}`, 20, 60)) || !(await allow(`reset:${email}`, 3, 60)))
    redirect("/forgot-password?message=Too many requests. Try again in an hour.");
  // Sent after the response, so timing does not reveal whether an account exists
  after(async () => {
    const user = await (await mongo()).db.collection("users").findOne({ email });
    if (!user) return;
    const token = randomBytes(32).toString("hex");
    await (await resets()).insertOne({ _id: hash(token), userId: user._id, expiresAt: new Date(Date.now() + 30 * 60000) });
    await nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } }).sendMail({
      from: `Classmate <${GMAIL_USER}>`, to: email, subject: "Reset your Classmate password",
      text: `Use this link within 30 minutes:\n${APP_URL}/reset-password?token=${token}\n\nIf you did not ask for this, ignore this email.`,
    });
  });
  redirect("/forgot-password?message=If that email has an account, a reset link is on its way. Check spam too.");
}
export async function resetPassword(f: FormData) {
  const token = String(f.get("token")), password = String(f.get("password"));
  if (password.length < 8 || password.length > 72) redirect("/forgot-password?message=Use 8 to 72 characters. Open your email link again.");
  const col = await resets();
  // Deleting while reading makes each link work once
  const r = await col.findOneAndDelete({ _id: hash(token), expiresAt: { $gt: new Date() } });
  if (!r) redirect("/forgot-password?message=That link has expired or was used. Request a new one.");
  await (await mongo()).db.collection("users").updateOne({ _id: r.userId },
    { $set: { password: await bcrypt.hash(password, 12), passwordChangedAt: new Date() } });
  await col.deleteMany({ userId: r.userId });
  redirect("/login?error=Password changed. Please log in.");
}
