import { currentUser, mongo } from "@/lib/server";

export async function GET() {
  const u = await currentUser();
  if (!u) return new Response("Please log in", { status: 401 });
  const { db } = await mongo();
  const find = (name: string, q: object) => db.collection(name).find(q, { projection: { savedBy: 0, likes: 0, comments: 0, replies: 0, attendees: 0 } }).toArray();
  const data = { profile: u, posts: await find("posts", { authorId: u._id }), messagesSent: await find("messages", { from: u._id }),
    resources: await find("resources", { authorId: u._id }), studyTasks: await find("study_tasks", { userId: u._id }), payments: await find("payments", { userId: u._id }), tickets: await find("event_payments", { userId: u._id }) };
  return new Response(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="classmate-my-data.json"', "Cache-Control": "no-store" } });
}
