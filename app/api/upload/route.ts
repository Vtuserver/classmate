import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentUser } from "@/lib/server";
import { allow } from "@/lib/limit";

export async function POST(request: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Please log in" }, { status: 401 });
  try {
    return Response.json(await handleUpload({ request, body: (await request.json()) as HandleUploadBody,
      onBeforeGenerateToken: async (path) => {
        if (!path.startsWith(`u/${u._id}/`) || !(await allow(`upload:${u._id}`, 30, 60))) throw new Error("Upload not allowed. Try again later.");
        return { addRandomSuffix: true, maximumSizeInBytes: 25 * 1024 * 1024, allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif",
          "video/mp4", "video/webm", "video/quicktime", "audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/wav", "audio/webm"] };
      } }));
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}
