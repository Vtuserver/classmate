import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import type { Db } from "mongodb";
import { mongo } from "./server";

export const groups = {
  "Payments (PaymentPoint)": ["PAYMENTPOINT_API_SECRET", "PAYMENTPOINT_API_KEY", "PAYMENTPOINT_BUSINESS_ID", "PAYMENTPOINT_SECURITY_KEY"],
  "Classmate AI (OpenAI)": ["OPENAI_API_KEY", "OPENAI_MODEL"],
  "Live sessions (LiveKit)": ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"],
  "Password reset (Gmail)": ["GMAIL_USER", "GMAIL_APP_PASSWORD"],
  "Phone notifications": ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"],
  "Uploads (Vercel Blob)": ["BLOB_READ_WRITE_TOKEN"],
};
export const keyNames = Object.values(groups).flat();
type Stored = { _id: string } & Record<string, string>;
const fromVercel: Record<string, string | undefined> = Object.fromEntries(keyNames.map((n) => [n, process.env[n]?.trim()]));

// AUTH_SECRET stays in Vercel, so a copy of the database alone cannot reveal the keys.
const master = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be 32+ characters");
  return createHash("sha256").update("payment-keys:" + s).digest();
};
function encrypt(text: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", master(), iv);
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64");
}
function decrypt(value: string) {
  const b = Buffer.from(value, "base64"), d = createDecipheriv("aes-256-gcm", master(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
let loaded = 0;
// A key saved by the admin wins; otherwise the Vercel variable is used.
export async function applyKeys(db: Db) {
  if (Date.now() - loaded < 15000) return;
  const saved = await db.collection<Stored>("secret_settings").findOne({ _id: "paymentpoint" });
  for (const n of keyNames) {
    let value = fromVercel[n];
    if (saved?.[n]) try { value = decrypt(saved[n]); } catch { console.error("Could not read saved key; save it again:", n); }
    if (value) process.env[n] = value; else delete process.env[n];
  }
  loaded = Date.now();
}
export async function paymentKeys() {
  await mongo();
  return process.env as Record<string, string | undefined>;
}
export async function keyStatus() {
  const saved = await (await mongo()).db.collection<Stored>("secret_settings").findOne({ _id: "paymentpoint" });
  return Object.fromEntries(keyNames.map((n) => [n, saved?.[n] ? "Saved by admin" : fromVercel[n] ? "Set in Vercel" : "Not set"]));
}
export async function saveKeys(values: Record<string, string>, remove: string[]) {
  const col = (await mongo()).db.collection<Stored>("secret_settings");
  const set = Object.fromEntries(Object.entries(values).map(([n, v]) => [n, encrypt(v)]));
  if (Object.keys(set).length) await col.updateOne({ _id: "paymentpoint" }, { $set: set }, { upsert: true });
  if (remove.length) await col.updateOne({ _id: "paymentpoint" }, { $unset: Object.fromEntries(remove.map((n) => [n, ""])) });
  loaded = 0;
}
