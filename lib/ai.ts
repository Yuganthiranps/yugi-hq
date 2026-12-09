import { getVercelOidcToken } from "@vercel/oidc";

// One way to call Claude (Anthropic Messages API shape) for the whole app.
// Order: your own ANTHROPIC_API_KEY if set; otherwise Vercel AI Gateway, which on Vercel signs in
// automatically with the project's OIDC token (no key needed), or with AI_GATEWAY_API_KEY elsewhere.
export type ClaudeBody = { system?: string; messages: unknown[]; tools?: unknown[]; max_tokens?: number };
export type ClaudeResult =
  | { ok: true; content: { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }[]; stop_reason: string }
  | { ok: false; status: number; error: string };

async function gatewayToken() {
  if (process.env.AI_GATEWAY_API_KEY) return process.env.AI_GATEWAY_API_KEY;
  try {
    return await getVercelOidcToken();
  } catch {
    return null;
  }
}

export async function claude(body: ClaudeBody): Promise<ClaudeResult> {
  const direct = process.env.ANTHROPIC_API_KEY;
  let url: string, headers: Record<string, string>, model: string;
  if (direct) {
    url = "https://api.anthropic.com/v1/messages";
    headers = { "x-api-key": direct };
    model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  } else {
    const token = await gatewayToken();
    if (!token) return { ok: false, status: 503, error: "AI is not set up: deploy on Vercel (AI Gateway) or add ANTHROPIC_API_KEY." };
    url = "https://ai-gateway.vercel.sh/v1/messages";
    headers = { authorization: `Bearer ${token}`, "x-api-key": token };
    model = process.env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5.5";
  }

  const r = await fetch(url, {
    method: "POST",
    headers: { ...headers, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: body.max_tokens ?? 1024,
      ...(body.system ? { system: body.system } : {}),
      messages: body.messages,
      ...(body.tools && body.tools.length ? { tools: body.tools } : {}),
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = String(data?.error?.message || data?.error || `AI error ${r.status}`);
    console.error("claude", r.status, msg);
    // 402: no AI Gateway credits; 403 customer_verification_required: Vercel wants a card on file for free credits
    const status = r.status === 429 ? 429 : r.status === 402 || r.status === 403 || r.status === 401 ? 503 : 502;
    return { ok: false, status, error: msg };
  }
  return { ok: true, content: data.content ?? [], stop_reason: data.stop_reason };
}
