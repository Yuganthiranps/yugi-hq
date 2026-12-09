"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

export type Card = { name?: string; role?: string; company?: string; email?: string; phone?: string; linkedin?: string; note?: string };

const TAGS = ["Founder friend", "Investor", "Mentor", "Advisor", "Customer", "Talent/Hire", "Other"];

function vcard(c: Card) {
  const e = (s?: string) => (s || "").replace(/[\\,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const [first, ...rest] = (c.name || "").trim().split(/\s+/);
  return [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${e(rest.join(" "))};${e(first)};;;`, `FN:${e(c.name)}`,
    c.company ? `ORG:${e(c.company)}` : "", c.role ? `TITLE:${e(c.role)}` : "",
    c.phone ? `TEL;TYPE=CELL:${e(c.phone)}` : "", c.email ? `EMAIL:${e(c.email)}` : "",
    c.linkedin ? `URL:${e(c.linkedin.startsWith("http") ? c.linkedin : "https://www.linkedin.com/in/" + c.linkedin)}` : "",
    "END:VCARD",
  ].filter(Boolean).join("\r\n");
}

export default function ConnectForm({ token, card }: { token: string; card: Card }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  const first = (card.name || "me").split(" ")[0];
  const vcfHref = "data:text/vcard;charset=utf-8," + encodeURIComponent(vcard(card));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const p = Object.fromEntries(["name", "company", "role", "tag", "phone", "email", "linkedin", "met", "note"].map((k) => [k, String(f.get(k) || "")]));
    if (!p.name.trim()) return;
    setState("sending");
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await sb.rpc("submit_contact", { p_token: token, p });
    if (error) {
      setErr(/rate_limited/.test(error.message) ? "Lots of people are connecting right now. Please try again in a bit." : /link_inactive/.test(error.message) ? "This QR code was just turned off." : "Couldn't send. Check your connection and try again.");
      setState("error");
    } else setState("done");
  }

  const save = (
    <a className="btn ghost cx-save" href={vcfHref} download={`${(card.name || "contact").replace(/[^\w ]+/g, "")}.vcf`}>
      Save {first}&apos;s contact
    </a>
  );

  if (state === "done")
    return (
      <section className="cx-card">
        <h2>You&apos;re connected 🎉</h2>
        <p className="muted">{first} has your details now. Save theirs to your phone too:</p>
        {save}
        <Details card={card} />
      </section>
    );

  return (
    <section className="cx-card">
      <Details card={card} />
      {save}
      <h2 style={{ marginTop: 22 }}>Share your details with {first}</h2>
      <form className="form" onSubmit={submit} style={{ marginTop: 12 }}>
        <input name="name" placeholder="Your full name *" required maxLength={80} autoComplete="name" />
        <div className="two">
          <input name="company" placeholder="Startup / company" maxLength={80} autoComplete="organization" />
          <input name="role" placeholder="Role" maxLength={60} autoComplete="organization-title" />
        </div>
        <div className="two">
          <input name="phone" type="tel" placeholder="Phone / WhatsApp" maxLength={30} autoComplete="tel" />
          <input name="email" type="email" placeholder="Email" maxLength={120} autoComplete="email" />
        </div>
        <input name="linkedin" placeholder="LinkedIn URL or username" maxLength={200} autoCapitalize="off" />
        <select name="tag" defaultValue="Founder friend" aria-label="I am a">
          {TAGS.map((t) => <option key={t} value={t}>{t === "Founder friend" ? "I'm a founder" : t === "Talent/Hire" ? "Looking for a role" : t === "Other" ? "Something else" : `I'm ${/^[AEIOU]/.test(t) ? "an" : "a"} ${t.toLowerCase()}`}</option>)}
        </select>
        <input name="met" placeholder="Where did we meet? (optional)" maxLength={80} />
        <textarea name="note" rows={3} placeholder="What are you building? How can we help each other?" maxLength={600} />
        {state === "error" && <p style={{ color: "var(--blue)", fontWeight: 700, margin: 0 }}>{err}</p>}
        <button className="btn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send my details"}</button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Only {first} can see what you share.</p>
      </form>
    </section>
  );
}

function Details({ card }: { card: Card }) {
  const li = card.linkedin ? (card.linkedin.startsWith("https://") ? card.linkedin : "https://www.linkedin.com/in/" + encodeURIComponent(card.linkedin)) : "";
  const wa = (card.phone || "").replace(/[^\d]/g, "");
  return (
    <div className="acts" style={{ marginTop: 0 }}>
      {card.phone && <a href={`tel:${card.phone.replace(/[^\d+]/g, "")}`}>Call</a>}
      {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener">WhatsApp</a>}
      {card.email && <a href={`mailto:${card.email}`}>Email</a>}
      {li && <a href={li} target="_blank" rel="noopener">LinkedIn</a>}
      {card.note && <p className="muted" style={{ width: "100%", margin: "8px 0 0" }}>{card.note}</p>}
    </div>
  );
}
