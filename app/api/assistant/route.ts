import { auth } from "@clerk/nextjs/server";

// Thin, signed-in-only proxy to the Anthropic Messages API. The browser runs the
// tool loop (add_item, add_transaction, add_contact…) so tools write through the
// same Supabase client and RLS as the rest of the app.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: "ANTHROPIC_API_KEY is not set" }, { status: 503 });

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

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 1024,
      system,
      messages,
      ...(tools.length ? { tools } : {}),
    }),
  });

  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    return Response.json(
      { error: data?.error?.message || "Assistant error" },
      { status: r.status === 429 ? 429 : 502 }
    );
  }
  return Response.json({ content: data.content, stop_reason: data.stop_reason });
}
