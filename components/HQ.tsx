"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UserButton, useSession, useUser } from "@clerk/nextjs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MARKUP } from "./markup";
import Tiger from "./Tiger";

declare global {
  interface Window {
    HQ?: {
      supabase: SupabaseClient;
      userId: string;
      firstName: string | null;
      qr: (text: string) => Promise<string>;
    };
  }
}

export default function HQ() {
  const { session, isLoaded } = useSession();
  const { user } = useUser();
  const host = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);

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
    window.HQ = { supabase, userId: user.id, firstName: user.firstName, qr };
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
