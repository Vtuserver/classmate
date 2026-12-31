import { mongo } from "./server";

const reserved = ["admin", "classmate", "support", "moderator", "official"];
export const cleanUsername = (v: unknown) => {
  const s = String(v ?? "").trim().replace(/^@/, "").toLowerCase();
  return /^[a-z0-9_]{3,20}$/.test(s) && !reserved.includes(s) ? s : null;
};
// The database itself refuses two accounts with the same username.
export async function uniqueUsernames() {
  await (await mongo()).db.collection("users").createIndex({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: "string" } } });
}
