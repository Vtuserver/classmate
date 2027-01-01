import { pruneExpired } from "./paid";
import { applyKeys } from "./keys";
import { MongoClient, ObjectId, Db } from "mongodb";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const g = globalThis as unknown as { m?: Promise<{ client: MongoClient; db: Db }> };
// Every database use also loads any keys the admin has saved.
export async function mongo() {
  const c = await connect();
  await applyKeys(c.db);
  await pruneExpired(c.db);
  return c;
}
function connect() {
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


// Role is read from the database on every call, so removing it takes effect at once.
export async function requireAdmin() {
  const u = await requireUser();
  return u.role === "admin" ? u : redirect("/");
}
