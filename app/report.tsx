"use client";
import { useActionState } from "react";
import { reportPost } from "./report-actions";
import { Submit } from "./ui";

export function Report({ id }: { id: string }) {
  const [message, action] = useActionState(reportPost, "");
  return <details><summary>Report</summary>
    <form action={action}><input type="hidden" name="id" value={id} />
      <select name="reason" aria-label="Reason">{["Spam", "Abuse or harassment", "False or harmful information", "Copyright", "Other"].map((r) => <option key={r}>{r}</option>)}</select>{" "}
      <Submit>Send report</Submit></form>
    <p role="status">{message}</p>
  </details>;
}
