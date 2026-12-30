"use client";
import { useState } from "react";
import { savePush } from "./actions";

export function PushButton({ publicKey }: { publicKey?: string }) {
  const [message, setMessage] = useState("");
  async function enable() {
    if (!publicKey) return setMessage("Phone alerts are not set up yet.");
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setMessage("Not supported here. On iPhone, add Classmate to your Home Screen and open it from there.");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setMessage("Notifications are blocked. Allow them in your phone or browser settings.");
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      setMessage((await savePush(JSON.stringify(sub))) ? "Phone alerts are on for this device." : "Could not turn on alerts.");
    } catch { setMessage("Could not turn on alerts. Please try again."); }
  }
  return <div className="card"><button type="button" onClick={enable}>Turn on phone alerts</button><p role="status">{message}</p></div>;
}
