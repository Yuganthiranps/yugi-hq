import { clerkClient } from "@clerk/nextjs/server";

export const GOOGLE_SCOPES = {
  gmail: "https://www.googleapis.com/auth/gmail.readonly",
  drive: "https://www.googleapis.com/auth/drive.readonly",
};

export class GoogleError extends Error {
  constructor(public code: "not_connected" | "missing_scope" | "google_error" | "bad_request", message: string, public status = 400) {
    super(message);
  }
}

/** The signed-in user's Google access token, issued through their Clerk Google connection. */
export async function googleToken(userId: string) {
  const client = await clerkClient();
  let res;
  try {
    res = await client.users.getUserOauthAccessToken(userId, "google");
  } catch {
    throw new GoogleError("not_connected", "Google isn't connected. Open Socials and tap Connect Gmail & Drive.", 409);
  }
  const t = res.data[0];
  if (!t?.token) throw new GoogleError("not_connected", "Google isn't connected. Open Socials and tap Connect Gmail & Drive.", 409);
  return { token: t.token, scopes: t.scopes ?? [] };
}

export async function gfetch(token: string, url: string) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 401 || r.status === 403) {
    const body = await r.text();
    if (/insufficient|scope|PERMISSION_DENIED/i.test(body) || r.status === 403)
      throw new GoogleError("missing_scope", "Google access is missing Gmail or Drive permission. Open Socials and tap Connect Gmail & Drive again.", 403);
    throw new GoogleError("not_connected", "Google sign-in expired. Open Socials and reconnect Google.", 409);
  }
  if (!r.ok) throw new GoogleError("google_error", `Google returned ${r.status}`, 502);
  return r;
}

const b64 = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
const strip = (h: string) =>
  h.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n").trim();

type Part = { mimeType?: string; body?: { data?: string }; parts?: Part[]; filename?: string };
function bodyText(p: Part): { text: string; html: string; files: string[] } {
  const out = { text: "", html: "", files: [] as string[] };
  const walk = (x: Part) => {
    if (x.filename) out.files.push(x.filename);
    if (x.mimeType === "text/plain" && x.body?.data && !out.text) out.text = b64(x.body.data);
    else if (x.mimeType === "text/html" && x.body?.data && !out.html) out.html = b64(x.body.data);
    x.parts?.forEach(walk);
  };
  walk(p);
  return out;
}
const hdr = (h: { name: string; value: string }[] | undefined, n: string) => h?.find((x) => x.name.toLowerCase() === n)?.value ?? "";

const GM = "https://gmail.googleapis.com/gmail/v1/users/me";
const DR = "https://www.googleapis.com/drive/v3/files";

export async function gmailSearch(token: string, q: string, max = 8) {
  const list = await (await gfetch(token, `${GM}/messages?maxResults=${Math.min(Math.max(max, 1), 15)}&q=${encodeURIComponent(q)}`)).json();
  const ids: { id: string; threadId: string }[] = list.messages ?? [];
  const msgs = await Promise.all(
    ids.map(async ({ id }) => {
      const m = await (await gfetch(token, `${GM}/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`)).json();
      const h = m.payload?.headers;
      return { id, from: hdr(h, "from"), subject: hdr(h, "subject"), date: hdr(h, "date"), snippet: m.snippet ?? "", unread: (m.labelIds ?? []).includes("UNREAD"), link: `https://mail.google.com/mail/u/0/#all/${m.threadId}` };
    })
  );
  return { query: q, count: msgs.length, messages: msgs };
}

export async function gmailRead(token: string, id: string) {
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) throw new GoogleError("bad_request", "Bad message id");
  const m = await (await gfetch(token, `${GM}/messages/${id}?format=full`)).json();
  const h = m.payload?.headers;
  const b = bodyText(m.payload ?? {});
  const text = (b.text || strip(b.html)).slice(0, 12000);
  return { id, from: hdr(h, "from"), to: hdr(h, "to"), subject: hdr(h, "subject"), date: hdr(h, "date"), attachments: b.files, body: text, link: `https://mail.google.com/mail/u/0/#all/${m.threadId}` };
}

export async function driveSearch(token: string, q: string, max = 10) {
  const esc = q.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const query = q.trim() ? `(name contains '${esc}' or fullText contains '${esc}') and trashed = false` : "trashed = false";
  const fields = "files(id,name,mimeType,modifiedTime,webViewLink,size,owners(displayName))";
  const url = `${DR}?pageSize=${Math.min(Math.max(max, 1), 20)}&q=${encodeURIComponent(query)}&fields=${encodeURIComponent(fields)}${q.trim() ? "" : "&orderBy=modifiedTime%20desc"}&supportsAllDrives=true&includeItemsFromAllDrives=true`;
  const r = await (await gfetch(token, url)).json();
  return {
    query: q,
    files: (r.files ?? []).map((f: Record<string, unknown>) => ({
      id: f.id, name: f.name, type: String(f.mimeType).replace("application/vnd.google-apps.", "google-"), modified: f.modifiedTime, link: f.webViewLink,
      owner: (f.owners as { displayName?: string }[] | undefined)?.[0]?.displayName,
    })),
  };
}

export async function driveRead(token: string, id: string) {
  if (!/^[A-Za-z0-9_-]{10,80}$/.test(id)) throw new GoogleError("bad_request", "Bad file id");
  const meta = await (await gfetch(token, `${DR}/${id}?fields=id,name,mimeType,size,webViewLink,modifiedTime&supportsAllDrives=true`)).json();
  const mt: string = meta.mimeType;
  const exportAs: Record<string, string> = {
    "application/vnd.google-apps.document": "text/plain",
    "application/vnd.google-apps.spreadsheet": "text/csv",
    "application/vnd.google-apps.presentation": "text/plain",
  };
  let text = "";
  if (exportAs[mt]) text = await (await gfetch(token, `${DR}/${id}/export?mimeType=${encodeURIComponent(exportAs[mt])}`)).text();
  else if (/^text\/|json|csv|xml|markdown/.test(mt) && Number(meta.size || 0) < 1_000_000) text = await (await gfetch(token, `${DR}/${id}?alt=media&supportsAllDrives=true`)).text();
  else return { id, name: meta.name, type: mt, link: meta.webViewLink, modified: meta.modifiedTime, content: null, note: "This file type can't be read as text here (e.g. PDF or image). Share the link instead." };
  return { id, name: meta.name, type: mt, link: meta.webViewLink, modified: meta.modifiedTime, content: text.slice(0, 15000), truncated: text.length > 15000 };
}
