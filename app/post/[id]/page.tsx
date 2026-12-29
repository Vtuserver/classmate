import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { PostCard } from "@/app/post";

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const { db } = await mongo();
  const post = /^[a-f0-9]{24}$/.test(id) ? await db.collection("posts").findOne({ _id: new ObjectId(id) }) : null;
  if (!post) return <p className="card">This post has been removed.</p>;
  const canWrite = !post.communityId || !!(await db.collection("communities").findOne({ _id: post.communityId, members: u._id }));
  return <PostCard post={post} userId={String(u._id)} canWrite={canWrite} />;
}
