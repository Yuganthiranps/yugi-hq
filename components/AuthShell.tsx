import Tiger from "./Tiger";

const FEATURES = [
  ["Tasks, meetings & college deadlines", "M9 11l3 3 8-8M4 6h2M4 12h2M4 18h2M10 18h10"],
  ["One-tap Google Calendar", "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"],
  ["Founder network & follow-ups", "M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-.01"],
  ["Budgets, runway & CSV import", "M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H3zM3 7l12-4v4"],
  ["AI assistant that adds it all for you", "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"],
];

/** Red tiger brand panel. With children it shows them beside the panel (sign-in / sign-up);
 *  without, it is the full-screen launch page with call-to-action buttons. */
export default function AuthShell({ children }: { children?: React.ReactNode }) {
  return (
    <main className="auth" style={children ? undefined : { gridTemplateColumns: "minmax(0,1fr)" }}>
      <section className="auth-brand" style={children ? undefined : { alignItems: "center", textAlign: "center" }}>
        <div className="disk">
          <Tiger size="82%" />
        </div>
        <h1>Yugi HQ</h1>
        <p className="auth-sub">Plan the day. Ship the startup. Ace the semester.</p>
        <ul className="auth-feats" style={children ? undefined : { display: "grid", textAlign: "left" }}>
          {FEATURES.map(([label, d]) => (
            <li key={label}>
              <span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={d} />
                </svg>
              </span>
              {label}
            </li>
          ))}
        </ul>
        {!children && (
          <div className="auth-cta">
            <a className="p" href="/sign-up">Get started</a>
            <a className="s" href="/sign-in">Sign in</a>
          </div>
        )}
      </section>
      {children && <section className="auth-card">{children}</section>}
    </main>
  );
}
