import { MongoClient, ObjectId, Db } from "mongodb";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const g = globalThis as unknown as { m?: Promise<{ client: MongoClient; db: Db }> };
export function mongo() {
  return (g.m ??= (async () => {
    const client = await new MongoClient(process.env.MONGODB_URI!).connect();
    const db = client.db("classmate");
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("payments").createIndex({ reference: 1 }, { unique: true }),
      db.collection("communities").createIndex({ name: 1 }, { unique: true }),
      db.collection("posts").createIndex({ createdAt: -1 }),
      ...[["monthly", "Monthly", 1500, 1], ["annual", "Annual", 15000, 12]].map(([_id, name, price, months]) =>
        db.collection<{ _id: string }>("subscription_plans").updateOne(
          { _id: _id as string }, { $setOnInsert: { name, price, months } }, { upsert: true })),
    ]);
    return { client, db };
  })().catch((e) => { g.m = undefined; throw e; }));
}

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be 32+ characters");
  return new TextEncoder().encode(s);
}
export async function signIn(id: string) {
  const token = await new SignJWT({ id }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set("session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 604800, path: "/" });
}
export async function currentUser() {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;
  let id: string, issued: number;
  try { const { payload } = await jwtVerify(token, key()); id = payload.id as string; issued = payload.iat ?? 0; } catch { return null; }
  const { db } = await mongo();
  const user = await db.collection("users").findOne({ _id: new ObjectId(id) }, { projection: { password: 0 } });
  // A password reset signs out older sessions
  if (user?.passwordChangedAt && issued < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  return user?.suspended ? null : user;
}
export async function requireUser() {
  return (await currentUser()) ?? redirect("/");
}

export async function paystack(path: string, body?: object) {
  const res = await fetch("https://api.paystack.co" + path, {
    method: body ? "POST" : "GET", cache: "no-store", body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
  });
  const json = await res.json();
  if (!res.ok || !json.status) throw new Error(json.message || "Paystack request failed");
  return json.data;
}

// Grants Plus only after Paystack confirms, and only once per reference.
export async function settle(reference: string) {
  const { client, db } = await mongo();
  const payments = db.collection("payments");
  const p = await payments.findOne({ reference });
  if (!p || p.status === "success") return;
  const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (tx.status === "failed") await payments.updateOne({ reference, status: "pending" }, { $set: { status: "failed" } });
  if (tx.status !== "success" || tx.amount !== p.amount * 100 || tx.currency !== "NGN") return;
  await client.withSession((session) => session.withTransaction(async () => {
    const r = await payments.updateOne({ reference, status: { $ne: "success" } },
      { $set: { status: "success", paidAt: new Date() } }, { session });
    if (!r.modifiedCount) return;
    await db.collection("users").updateOne({ _id: p.userId }, [{ $set: { plusTier: p.tier ?? "bronze", plusUntil: { $dateAdd: { unit: "month", amount: p.months,
      startDate: { $cond: [{ $eq: [{ $ifNull: ["$plusTier", "bronze"] }, p.tier ?? "bronze"] }, { $max: ["$$NOW", "$plusUntil"] }, "$$NOW"] } } } } }], { session });
  }));
}

// Role is read from the database on every call, so removing it takes effect at once.
export async function requireAdmin() {
  const u = await requireUser();
  return u.role === "admin" ? u : redirect("/");
}
