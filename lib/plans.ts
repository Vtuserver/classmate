import type { ObjectId } from "mongodb";
import { mongo } from "./server";

export type Plan = { _id: string; name: string; price: number; months: number; ai: number; join: number; start: number; followers: number; uploads: number };
export const tierIds = ["free", "bronze", "silver", "gold", "scholar"];
// Starting values only. After first use, the admin's saved values apply.
const defaults: Plan[] = [["free", "Free", 0, 0, 5, 5, 3, 500], ["bronze", "Bronze", 1500, 1, 20, 20, 10, 2000], ["silver", "Silver", 3000, 1, 40, 50, 25, 5000],
  ["gold", "Gold", 5000, 1, 80, 150, 60, 20000], ["scholar", "Scholar", 15000, 12, 100, 300, 100, 100000]]
  .map(([_id, name, price, months, ai, join, start, followers]) => ({ _id, name, price, months, ai, join, start, followers }) as Plan);
const uploadDefaults: Record<string, number> = { free: 5, bronze: 30, silver: 80, gold: 200, scholar: 300 };
for (const p of defaults) p.uploads = uploadDefaults[p._id];

export async function getPlans() {
  const col = (await mongo()).db.collection<Plan>("plan_tiers");
  await Promise.all(defaults.map(({ _id, ...rest }) => col.updateOne({ _id }, { $setOnInsert: rest }, { upsert: true })));
  // Plans saved before a new limit existed pick up its default
  return (await col.find().toArray()).map((p) => ({ ...defaults.find((d) => d._id === p._id)!, ...p })).sort((a, b) => tierIds.indexOf(a._id) - tierIds.indexOf(b._id));
}
export const activeTier = (u: { plusUntil?: Date; plusTier?: string }) => (u.plusUntil && u.plusUntil > new Date() ? u.plusTier ?? "bronze" : "free");
export async function planFor(u: { plusUntil?: Date; plusTier?: string }) {
  const plans = await getPlans();
  return plans.find((p) => p._id === activeTier(u))!;
}

async function usage(userId: ObjectId) {
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }).slice(0, 7);
  const col = (await mongo()).db.collection<{ _id: string; joined: string[]; started: number }>("live_usage"), _id = `${userId}:${month}`;
  await col.updateOne({ _id }, { $setOnInsert: { joined: [], started: 0 } }, { upsert: true });
  return { col, _id };
}
// Rejoining the same session does not count again.
export async function useJoin(userId: ObjectId, roomId: string, max: number) {
  const { col, _id } = await usage(userId);
  const r = await col.updateOne({ _id, $or: [{ joined: roomId }, { $expr: { $lt: [{ $size: "$joined" }, max] } }] }, { $addToSet: { joined: roomId } });
  return r.matchedCount > 0;
}
export async function useStart(userId: ObjectId, max: number) {
  const { col, _id } = await usage(userId);
  return (await col.updateOne({ _id, started: { $lt: max } }, { $inc: { started: 1 } })).modifiedCount > 0;
}
