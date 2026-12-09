import { getVercelOidcToken } from "@vercel/oidc";

// Public, read-only check of the app's Claude connection. Shows no secrets and no balances.
// /api/ai-health        → can the app authenticate to AI Gateway? (free: no model call)
// /api/ai-health?deep=1 → also sends one tiny Claude request (at most once a minute per server instance)
export const dynamic = "force-dynamic";
let lastDeep = 0;

export async function GET(req: Request) {
  const deep = new URL(req.url).searchParams.get("deep") === "1";
  if (process.env.ANTHROPIC_API_KEY) return Response.json({ via: "anthropic_api_key", ok: true, note: "Using your own Anthropic key." });

  let token = process.env.AI_GATEWAY_API_KEY || null;
  let via = token ? "ai_gateway_api_key" : "ai_gateway_oidc";
  if (!token) {
    try {
      token = await getVercelOidcToken();
    } catch {
      token = null;
    }
  }
  if (!token) return Response.json({ via, ok: false, problem: "no_token", hint: "The app could not get a Vercel OIDC token. Check that OIDC is enabled in Vercel → Project → Settings → Security." });

  const auth = { authorization: `Bearer ${token}` };
  const credits = await fetch("https://ai-gateway.vercel.sh/v1/credits", { headers: auth }).catch(() => null);
  const result: Record<string, unknown> = { via, auth_ok: !!credits && credits.ok, credits_status: credits?.status ?? null };
  if (credits?.ok) {
    const c = await credits.json().catch(() => ({}));
    result.has_balance = Number(c?.balance ?? 0) > 0;
  }

  if (deep) {
    if (Date.now() - lastDeep < 60_000) return Response.json({ ...result, deep: "skipped: try again in a minute" });
    lastDeep = Date.now();
    const r = await fetch("https://ai-gateway.vercel.sh/v1/messages", {
      method: "POST",
      headers: { ...auth, "x-api-key": token, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5.5", max_tokens: 5, messages: [{ role: "user", content: "Say OK" }] }),
    }).catch(() => null);
    const body = r ? await r.json().catch(() => ({})) : {};
    const err = body?.error;
    result.model_call = r?.ok ? "ok" : { status: r?.status ?? null, type: err?.type ?? null, message: typeof err?.message === "string" ? err.message.slice(0, 200) : null };
  }

  const mc = result.model_call as { type?: string; status?: number } | string | undefined;
  result.ok = result.auth_ok === true && (!deep || mc === "ok");
  if (typeof mc === "object" && mc) {
    result.hint =
      mc.type === "customer_verification_required" || mc.status === 403
        ? "Vercel needs a payment method on the team to unlock free AI Gateway credits: Vercel → AI Gateway (or Settings → Billing) → add a card."
        : mc.status === 402
          ? "AI Gateway credits are used up or a budget is reached: Vercel → AI Gateway → top up credits or raise the budget."
          : mc.status === 401
            ? "AI Gateway rejected the sign-in token."
            : "AI Gateway returned an error; see the message.";
  }
  return Response.json(result);
}
