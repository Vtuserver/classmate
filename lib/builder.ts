import { mongo } from "./server";

export type Builder = { _id: string; name?: string; role?: string; bio?: string; email?: string; phone?: string; address?: string; website?: string; photo?: string };
export async function getBuilder() {
  return (await mongo()).db.collection<Builder>("site_content").findOne({ _id: "builder" });
}
