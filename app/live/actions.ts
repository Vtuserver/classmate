"use server";
import { planFor, useStart } from "@/lib/plans";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { RoomServiceClient } from "livekit-server-sdk";
import { mongo, requireUser } from "@/lib/server";
import { allow } from "@/lib/limit";
import { notify } from "@/lib/notify";

const service = () => new RoomServiceClient(process.env.LIVEKIT_URL!.replace(/^ws/, "http"), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);

export async function startRoom(f: FormData) {
  const u = await requireUser(), title = String(f.get("title") ?? "").trim().slice(0, 100);
  if (!process.env.LIVEKIT_URL || !title || !(await allow(`live:${u._id}`, 5, 60))) redirect("/live?error=Could not start. Check the title and setup (5 rooms an hour).");
  if (u.role !== "admin" && !(await useStart(u._id, (await planFor(u as never)).start))) redirect("/live?error=You have started all the live sessions your plan allows this month. See Plus to upgrade.");
  const { db } = await mongo();
  const r = await db.collection("live_rooms").insertOne({ title, kind: f.get("kind") === "audio" ? "audio" : "video", stream: f.get("mode") === "stream",
    hostId: u._id, host: u.name, banned: [], ended: false, createdAt: new Date() });
  const followers = await db.collection("follows").find({ followingId: u._id }).limit(100).toArray();
  await Promise.all(followers.map((x) => notify(x.followerId, u as never, `is live: ${title}`, `/live/${r.insertedId}`)));
  redirect(`/live/${r.insertedId}`);
}
// Only the host or an admin may end a room or remove someone.
export async function manageRoom(f: FormData) {
  const u = await requireUser(), id = String(f.get("id")), person = String(f.get("person") ?? "");
  if (!ObjectId.isValid(id)) return;
  const col = (await mongo()).db.collection("live_rooms"), _id = new ObjectId(id);
  const room = await col.findOne(u.role === "admin" ? { _id } : { _id, hostId: u._id });
  if (!room) return;
  if (person) {
    await col.updateOne({ _id }, { $addToSet: { banned: person } });
    await service().removeParticipant(id, person).catch(() => {});
    revalidatePath(`/live/${id}`);
  } else {
    await col.updateOne({ _id }, { $set: { ended: true } });
    await service().deleteRoom(id).catch(() => {});
    redirect("/live");
  }
}
