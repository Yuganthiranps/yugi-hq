import { createClient } from "@supabase/supabase-js";
import ConnectForm, { type Card } from "@/components/ConnectForm";
import Tiger from "@/components/Tiger";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "Connect · Yugi HQ", robots: { index: false } };
}

// Public page behind the QR code. Anyone with the link sees the owner's card and can share their details.
export default async function ConnectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let card: Card | null = null;
  if (/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data } = await sb.rpc("get_contact_card", { p_token: token });
    card = (data as Card | null) ?? null;
  }

  return (
    <main className="cx">
      <section className="cx-top">
        <div className="disk cx-disk">
          <Tiger size="82%" />
        </div>
        {card ? (
          <>
            <h1>{card.name || "Let's connect"}</h1>
            {(card.role || card.company) && <p className="auth-sub">{[card.role, card.company].filter(Boolean).join(" · ")}</p>}
          </>
        ) : (
          <>
            <h1>Link not active</h1>
            <p className="auth-sub">This QR code has been turned off. Ask for a new one.</p>
          </>
        )}
      </section>
      {card && <ConnectForm token={token} card={card} />}
    </main>
  );
}
