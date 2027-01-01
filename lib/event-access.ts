import type { Document, ObjectId } from "mongodb";
import { mongo } from "./server";

type Viewer = { _id: ObjectId; role?: string };
// Members-only events are visible to that community's members, its owner and admins.
export async function eventFilter(u: Viewer) {
  if (u.role === "admin") return {};
  const mine = await (await mongo()).db.collection("communities").find({ $or: [{ members: u._id }, { ownerId: u._id }] }, { projection: { _id: 1 } }).toArray();
  return { $or: [{ communityId: null }, { communityId: { $in: mine.map((c) => c._id) } }] };
}
export async function canSeeEvent(e: Document, u: Viewer) {
  if (!e.communityId || u.role === "admin") return true;
  return !!(await (await mongo()).db.collection("communities").findOne({ _id: e.communityId, $or: [{ members: u._id }, { ownerId: u._id }] }));
}
