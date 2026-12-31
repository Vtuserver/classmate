import { requireUser } from "@/lib/server";
import { AiForm } from "./form";
export const maxDuration = 60;

export default async function Page() {
  await requireUser();
  return <><h1>Classmate AI</h1><p><small>Your daily limit depends on your <a href="/billing">plan</a>. Do not paste private information.</small></p><AiForm /></>;
}
