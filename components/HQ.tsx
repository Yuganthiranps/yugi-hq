"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UserButton, useSession, useUser } from "@clerk/nextjs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MARKUP } from "./markup";
import Tiger from "./Tiger";

const SCOPES = {
  gmail: "https://www.googleapis.com/auth/gmail.readonly",
  drive: "https://www.googleapis.com/auth/drive.readonly",
};

type GoogleStatus = { connected: boolean; email?: string; gmail: boolean; drive: boolean };

declare global {
  interface Window {
    HQ?: {
      supabase: SupabaseClient;
      userId: string;
      firstName: string | null;
      googleStatus: () => GoogleStatus;
      connectGoogle: () => Promise<void>;
      qr: (text: string) => Promise<string>;
    };
  }
}

export default function HQ() {
  const { session, isLoaded } = useSession();
  const { user } = useUser();
  const host = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const userRef = useRef(user);
  userRef.current = user;
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  // Google account linked through Clerk, and which read-only scopes it has granted.
  const googleStatus = (): GoogleStatus => {
    const ga = userRef.current?.externalAccounts.find((a) => a.provider === "google");
    if (!ga) return { connected: false, gmail: false, drive: false };
    const s = ga.approvedScopes || "";
    return { connected: true, email: ga.emailAddress, gmail: s.includes(SCOPES.gmail), drive: s.includes(SCOPES.drive) };
  };

  // Sends the user to Google to approve read-only Gmail + Drive, then back to the Socials tab.
  const connectGoogle = async () => {
    const u = userRef.current;
    if (!u) return;
    const params = { additionalScopes: [SCOPES.gmail, SCOPES.drive], redirectUrl: `${location.origin}/app#socials` };
    const ga = u.externalAccounts.find((a) => a.provider === "google");
    const acc = ga ? await ga.reauthorize(params) : await u.createExternalAccount({ strategy: "oauth_google", ...params });
    const url = acc.verification?.externalVerificationRedirectURL;
    if (url) location.href = url.href;
  };

  useEffect(() => {
    if (!isLoaded || !session || !user || started.current || !host.current) return;
    started.current = true;

    // Supabase verifies the Clerk session token (third-party auth), and RLS limits every
    // query to rows whose user_id matches the token's `sub` claim.
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { accessToken: async () => (await session.getToken()) ?? null }
    );

    host.current.innerHTML = MARKUP;
    const qr = async (text: string) => {
      const QR = (await import("qrcode")).default;
      return QR.toDataURL(text, { width: 720, margin: 1, errorCorrectionLevel: "M", color: { dark: "#1a0a0c", light: "#ffffff" } });
    };
    window.HQ = { supabase, userId: user.id, firstName: user.firstName, googleStatus, connectGoogle, qr };
    setSlot(document.getElementById("userBtn"));

    const s = document.createElement("script");
    s.src = "/hq-app.js";
    document.body.appendChild(s);
  }, [isLoaded, session, user]);

  return (
    <>
      {!slot && (
        <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center" }} aria-busy="true">
          <Tiger size={96} title="Loading Yugi HQ" />
        </div>
      )}
      <div ref={host} />
      {slot && createPortal(<UserButton />, slot)}
    </>
  );
}
