import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentUser } from "@/lib/server";
import { allow } from "@/lib/limit";
import { planFor } from "@/lib/plans";

export async function POST(request: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Please log in" }, { status: 401 });
  try {
    return Response.json(await handleUpload({ request, body: (await request.json()) as HandleUploadBody,
      onBeforeGenerateToken: async (path) => {
        if (!path.startsWith(`u/${u._id}/`)) throw new Error("Upload not allowed.");
        const max = u.role === "admin" ? 1000 : (await planFor(u as never)).uploads;
        if (!(await allow(`attach:${u._id}`, max, 1440))) throw new Error(`Your plan allows ${max} attachments a day. See Plus to upload more.`);
        return { addRandomSuffix: true, maximumSizeInBytes: 25 * 1024 * 1024, allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif",
          "video/mp4", "video/webm", "video/quicktime", "audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/wav", "audio/webm",
          "application/pdf", "text/plain", "application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation"] };
      } }));
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}
