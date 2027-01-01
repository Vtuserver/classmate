import type { Db, ObjectId } from "mongodb";
import { mongo } from "./server";

export type Settings = { _id: string; professionalFee: number; principalFee: number; professionalCommission: number; principalCommission: number };
const defaults = { professionalFee: 5000, principalFee: 15000, professionalCommission: 10, principalCommission: 5 };
export async function accountSettings(): Promise<Settings> {
  const saved = await (await mongo()).db.collection<Settings>("account_settings").findOne({ _id: "main" });
  return { _id: "main", ...defaults, ...saved };
}
export const canCharge = (u: { accountType?: string; role?: string }) => u.role === "admin" || u.accountType === "professional" || u.accountType === "principal";

let pruned = 0;
// Removes members whose paid time has ended.
export async function pruneExpired(db: Db) {
  if (Date.now() - pruned < 30000) return;
  pruned = Date.now();
  const col = db.collection<{ _id: string; communityId: ObjectId; userId: ObjectId; expiresAt: Date; active: boolean }>("paid_members");
  for (const m of await col.find({ active: true, expiresAt: { $lt: new Date() } }).limit(200).toArray()) {
    await db.collection("communities").updateOne({ _id: m.communityId }, { $pull: { members: m.userId } as never });
    await col.updateOne({ _id: m._id, expiresAt: m.expiresAt }, { $set: { active: false } });
  }
}
// Paid communities whose posts this person must not see.
export async function hiddenCommunities(u: { _id: ObjectId; role?: string }) {
  if (u.role === "admin") return [];
  const list = await (await mongo()).db.collection("communities").find({ price: { $gt: 0 }, members: { $ne: u._id }, ownerId: { $ne: u._id } }, { projection: { _id: 1 } }).toArray();
  return list.map((c) => c._id);
}
