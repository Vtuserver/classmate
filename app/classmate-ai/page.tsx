import { requireUser } from "@/lib/server";
import { AiForm } from "./form";
export const maxDuration = 60;

export default async function Page() {
  await requireUser();
  return <><h1>Classmate AI</h1><p><small>Free: 5 requests a day. Plus: 30. Do not paste private information.</small></p><AiForm /></>;
}
