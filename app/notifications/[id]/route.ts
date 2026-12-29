import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { currentUser, mongo } from "@/lib/server";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser(), { id } = await params;
  let path = "/notifications";
  if (u && /^[a-f0-9]{24}$/.test(id)) {
    const n = await (await mongo()).db.collection("notifications").findOneAndUpdate({ _id: new ObjectId(id), userId: u._id }, { $set: { read: true } });
    if (n) path = n.link;
  }
  return NextResponse.redirect(new URL(path, req.url));
}
