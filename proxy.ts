import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Everything is private except the launch/login pages, the public QR contact pages, and icons/manifest.
const isPublic = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/c/(.*)",
  "/api/connect-agent",
  "/api/ai-health",
  "/manifest.webmanifest",
  "/icon(.*)",
  "/apple-icon(.*)",
]);

const clerk = clerkMiddleware(async (auth, req) => {
  if (!isPublic(req)) await auth.protect();
});

// Settings the app cannot run without. If any is missing or malformed, show a clear setup page
// instead of a bare "Internal Server Error".
function setupProblems() {
  const env = process.env;
  const problems: string[] = [];
  const need = (k: string, ok: (v: string) => boolean, hint: string) => {
    const v = (env[k] || "").trim();
    if (!v) problems.push(`<b>${k}</b> is missing. ${hint}`);
    else if (!ok(v)) problems.push(`<b>${k}</b> looks wrong. ${hint}`);
  };
  need("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", (v) => /^pk_(test|live)_/.test(v), "Copy the Publishable key (starts with pk_) from Clerk → API keys.");
  need("CLERK_SECRET_KEY", (v) => /^sk_(test|live)_/.test(v), "Copy the Secret key (starts with sk_) from Clerk → API keys.");
  need("NEXT_PUBLIC_SUPABASE_URL", (v) => /^https:\/\/.+\.supabase\.co$/.test(v), "Use https://kmxzzfgtukywvtrnjrei.supabase.co");
  need("NEXT_PUBLIC_SUPABASE_ANON_KEY", (v) => v.length > 20, "Use the Supabase publishable key (starts with sb_publishable_).");
  return problems;
}

export default function proxy(req: NextRequest, ev: NextFetchEvent) {
  const problems = setupProblems();
  if (problems.length) {
    const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yugi HQ · setup needed</title></head>
<body style="margin:0;font:16px/1.5 -apple-system,system-ui,sans-serif;background:#fff5f5;color:#1a0a0c">
<main style="max-width:560px;margin:0 auto;padding:40px 20px">
<div style="background:#e11d2e;color:#fff;border-radius:22px;padding:22px"><h1 style="margin:0;font-size:28px">Almost there 🐯</h1><p style="margin:6px 0 0">Yugi HQ is deployed but some settings are missing.</p></div>
<ul style="padding-left:20px">${problems.map((p) => `<li style="margin:10px 0">${p}</li>`).join("")}</ul>
<p>Fix them in <b>Vercel → yugi-hq → Settings → Environment Variables</b> (tick Production, Preview and Development), then <b>Deployments → ⋯ → Redeploy</b>. Variables starting with NEXT_PUBLIC_ only take effect after a redeploy.</p>
</main></body></html>`;
    return new NextResponse(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  // Public QR pages and the QR agent never need a signed-in user: skip Clerk entirely for visitors.
  if (/^\/c\/|^\/api\/(connect-agent|ai-health)$/.test(req.nextUrl.pathname)) return NextResponse.next();
  return clerk(req, ev);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
