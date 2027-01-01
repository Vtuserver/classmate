import nodemailer from "nodemailer";
import type { ObjectId } from "mongodb";
import { mongo } from "./server";
import { allow } from "./limit";

// Emails the important alerts only. Likes and "is live" stay inside the app.
export async function emailNotice(userId: ObjectId, text: string, link: string) {
  try {
    const { db } = await mongo();
    const { GMAIL_USER, GMAIL_APP_PASSWORD, APP_URL } = process.env;
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !APP_URL || / liked your post| is live:/.test(text)) return;
    const user = await db.collection("users").findOne({ _id: userId });
    if (!user || user.suspended || user.emailOff) return;
    // One message email per sender an hour, with daily caps to stay within Gmail's limits
    if (link.startsWith("/messages/") && !(await allow(`mail-msg:${userId}:${link}`, 1, 60))) return;
    if (!(await allow(`mail:${userId}`, 10, 1440)) || !(await allow("mail:everyone", 400, 1440))) return;
    const base = APP_URL.replace(/\/$/, "");
    await nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }, connectionTimeout: 8000, socketTimeout: 10000 })
      .sendMail({ from: `Classmate <${GMAIL_USER}>`, to: user.email, subject: text.replace(/\s+/g, " ").slice(0, 120),
        text: `Hello ${user.name},\n\n${text}\n\nOpen Classmate: ${base}${link}\n\nTo stop these emails: ${base}/settings` });
  } catch (e) { console.error("Email notice failed", e); }
}
