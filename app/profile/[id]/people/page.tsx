import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";

export default async function People({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo(), _id = new ObjectId(id), follows = db.collection("follows");
  const names = async (ids: ObjectId[]) => (await db.collection("users").find({ _id: { $in: ids } }, { projection: { name: 1 } }).limit(100).toArray())
    .map((p) => <p key={String(p._id)} className="card"><a href={`/profile/${p._id}`}>{p.name}</a></p>);
  const followers = (await follows.find({ followingId: _id }).limit(100).toArray()).map((x) => x.followerId);
  const following = (await follows.find({ followerId: _id }).limit(100).toArray()).map((x) => x.followingId);
  return <><h2>Followers</h2>{await names(followers)}<h2>Following</h2>{await names(following)}</>;
}
