import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server";

export default async function MyProfile() {
  const u = await requireUser();
  redirect(`/profile/${u._id}`);
}
