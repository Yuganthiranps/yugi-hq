import { auth } from "@clerk/nextjs/server";
import { driveRead, driveSearch, gmailRead, gmailSearch, GoogleError, googleToken, GOOGLE_SCOPES } from "@/lib/google";

// Read-only Gmail and Google Drive access for the signed-in user (used by the AI assistant).
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let b: { action?: string; q?: string; id?: string; max?: number };
  try {
    b = await req.json();
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }

  try {
    const { token, scopes } = await googleToken(userId);
    const q = String(b.q ?? "").slice(0, 300);
    const id = String(b.id ?? "");
    switch (b.action) {
      case "status":
        return Response.json({ connected: true, gmail: scopes.includes(GOOGLE_SCOPES.gmail), drive: scopes.includes(GOOGLE_SCOPES.drive) });
      case "gmail_search":
        return Response.json(await gmailSearch(token, q, b.max));
      case "gmail_read":
        return Response.json(await gmailRead(token, id));
      case "drive_search":
        return Response.json(await driveSearch(token, q, b.max));
      case "drive_read":
        return Response.json(await driveRead(token, id));
      default:
        return Response.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof GoogleError) return Response.json({ error: e.message, code: e.code }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Google request failed", code: "google_error" }, { status: 502 });
  }
}
