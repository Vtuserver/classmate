"use client";
import { useState } from "react";
import { LiveKitRoom, VideoConference, AudioConference, RoomAudioRenderer } from "@livekit/components-react";
import "@livekit/components-styles";
import { Tools } from "./tools";

export function Stage({ token, url, video, hostId, isHost, canShare }: { token: string; url: string; video: boolean; hostId: string; isHost: boolean; canShare: boolean }) {
  const [state, setState] = useState<"waiting" | "in" | "left">("waiting");
  const [error, setError] = useState("");
  // Joining needs a tap, so phones allow sound and nobody is put on camera by surprise
  if (state !== "in") return <div className="card"><button onClick={() => { setError(""); setState("in"); }}>{state === "left" ? "Rejoin" : "Join now"}</button>
    <p>Your camera and microphone stay off until you turn them on.</p>{error && <p className="error">{error}</p>}</div>;
  return <LiveKitRoom token={token} serverUrl={url} connect audio={false} video={false} data-lk-theme="default" style={{ borderRadius: 16, overflow: "hidden" }}
    onDisconnected={() => setState("left")} onError={(e) => setError(e.message)} onMediaDeviceFailure={() => setError("Allow camera and microphone access.")}>
    <Tools hostId={hostId} isHost={isHost} canShare={canShare} />
    <div style={{ height: "65vh" }}>{video ? <VideoConference /> : <AudioConference />}</div>
    {!video && <RoomAudioRenderer />}
  </LiveKitRoom>;
}
