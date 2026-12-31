import { notFound, redirect } from "next/navigation";
import { requireUser, mongo } from "@/lib/server";
import { cleanUsername } from "@/lib/username";

export default async function ByUsername({ params }: { params: Promise<{ username: string }> }) {
  await requireUser();
  const username = cleanUsername((await params).username);
  const p = username && (await (await mongo()).db.collection("users").findOne({ username }, { projection: { _id: 1 } }));
  if (!p) notFound();
  redirect(`/profile/${p._id}`);
}
