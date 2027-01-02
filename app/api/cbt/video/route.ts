import { put } from "@vercel/blob";
import { ObjectId } from "mongodb";
import { currentUser, mongo } from "@/lib/server";
import { allow } from "@/lib/limit";

export async function POST(req: Request) {
  const u = await currentUser(), id = new URL(req.url).searchParams.get("attempt") ?? "";
  if (!u || !/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 401 });
  const { db } = await mongo();
  const a = await db.collection("cbt_attempts").findOne({ _id: new ObjectId(id), userId: u._id });
  // The last clip arrives just after submitting, so allow a short grace period
  if (!a || (a.status !== "open" && Date.now() - a.submittedAt?.getTime() > 120000) || !(await db.collection("cbts").findOne({ _id: a.cbtId, record: true }))) return new Response(null, { status: 403 });
  const type = (req.headers.get("content-type") ?? "").split(";")[0], data = await req.arrayBuffer();
  if (!["video/webm", "video/mp4"].includes(type) || !data.byteLength || data.byteLength > 4_000_000 || !(await allow(`cbtvideo:${id}`, 700, 1440))) return new Response(null, { status: 400 });
  const blob = await put(`cbt/${a.cbtId}/${id}.${type.split("/")[1]}`, Buffer.from(data), { access: "public", addRandomSuffix: true, contentType: type });
  await db.collection("cbt_videos").insertOne({ cbtId: a.cbtId, attemptId: a._id, url: blob.url, createdAt: new Date() });
  return new Response(null, { status: 204 });
}
