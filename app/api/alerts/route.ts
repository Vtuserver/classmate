import { currentUser, mongo } from "@/lib/server";

export async function GET(req: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ items: [] }, { status: 401 });
  const since = new Date(Number(new URL(req.url).searchParams.get("since")) || Date.now());
  const list = await (await mongo()).db.collection("notifications").find({ userId: u._id, read: false, createdAt: { $gt: since } }).sort({ createdAt: -1 }).limit(3).toArray();
  return Response.json({ now: Date.now(), items: list.map((n) => ({ id: String(n._id), text: n.text, at: n.createdAt.getTime() })) }, { headers: { "Cache-Control": "no-store" } });
}
