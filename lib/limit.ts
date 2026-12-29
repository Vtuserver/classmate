import { headers } from "next/headers";
import { mongo } from "./server";

export async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
let indexed: Promise<string> | undefined;
async function limits() {
  const col = (await mongo()).db.collection<{ _id: string; count: number; expiresAt: Date }>("rate_limits");
  await (indexed ??= col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }));
  return col;
}
// Counts an attempt. Returns false once there are more than `max` in the window.
export async function allow(key: string, max: number, minutes: number) {
  const live = { $gt: ["$expiresAt", "$$NOW"] };
  const doc = await (await limits()).findOneAndUpdate({ _id: key }, [{ $set: {
    count: { $cond: [live, { $add: ["$count", 1] }, 1] },
    expiresAt: { $cond: [live, "$expiresAt", { $dateAdd: { startDate: "$$NOW", unit: "minute", amount: minutes } }] },
  } }], { upsert: true, returnDocument: "after" });
  return doc!.count <= max;
}
export async function clearLimit(key: string) {
  await (await limits()).deleteOne({ _id: key });
}
