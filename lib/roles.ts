import { redirect } from "next/navigation";
import { requireAdmin } from "./server";

// The main admin is one set directly in the database, not appointed inside the app.
export const isSuper = (u: { role?: string; madeBy?: unknown }) => u.role === "admin" && !u.madeBy;
export async function requireSuper() {
  const u = await requireAdmin();
  return isSuper(u as never) ? u : redirect("/");
}
