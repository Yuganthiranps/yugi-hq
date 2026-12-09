import { auth } from "@clerk/nextjs/server";
import { claude } from "@/lib/ai";

// Signed-in-only proxy to Claude. The browser runs the tool loop (add_item, add_transaction,
// add_contact, Gmail/Drive…) so tools write through the same Supabase client and RLS as the app.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: { system?: unknown; messages?: unknown; tools?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const { system, messages, tools } = body;
  if (
    typeof system !== "string" || system.length > 30000 ||
    !Array.isArray(messages) || messages.length === 0 || messages.length > 40 ||
    !Array.isArray(tools) || tools.length > 10
  ) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const r = await claude({ system, messages, tools, max_tokens: 1024 });
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  return Response.json({ content: r.content, stop_reason: r.stop_reason });
}
