# Yugi HQ 🐯

A red-and-white web app for a student founder: tasks, meetings, college assignments, a founder network with follow-up review, money management with budgets and CSV import, social shortcuts, and an AI assistant.

- **Login:** Clerk (email, Google, Apple — whatever you switch on in Clerk)
- **Database:** Supabase Postgres. Row Level Security means every user sees only their own data.
- **Framework:** Next.js 16 (App Router), ready to deploy on Vercel
- **iPhone:** open the site in Safari → Share → **Add to Home Screen**. It then opens full-screen like a native app, with the tiger icon.

## Pages

| URL | What it is |
|---|---|
| `/` | Tiger launch page (signed-in users go straight to `/app`) |
| `/sign-in`, `/sign-up` | Clerk login, branded red |
| `/app` | The app: Today · Tasks · Calendar · College · Founder · Contacts · Money · Socials |
| `/api/assistant` | AI assistant endpoint (signed-in users only) |
| `/api/google` | Read-only Gmail & Drive for the assistant |
| `/c/<token>` | Public QR contact page |

## Setup (about 15 minutes)

### 1. Clerk
1. Create an application at https://dashboard.clerk.com. Turn on the sign-in methods you want (Email, Google, Apple…).
2. Copy the **Publishable key** and **Secret key** from *API keys*.
3. Open https://dashboard.clerk.com/setup/supabase and click **Activate Supabase integration**. This adds the `role: authenticated` claim Supabase needs. Copy the **Clerk domain** it shows.

### 2. Supabase: already done ✅
Project **yugi-hq** (Mumbai, `kmxzzfgtukywvtrnjrei`) is created, the tables and Row Level Security from [`supabase/schema.sql`](supabase/schema.sql) are applied, and its URL and publishable key are already in `.env.local`.
One step is left: **Authentication → Sign In / Providers → Third-Party Auth → Add provider → Clerk**, then paste the Clerk domain from step 1.
https://supabase.com/dashboard/project/kmxzzfgtukywvtrnjrei/auth/third-party

### 3. AI (Claude): nothing to set up on Vercel
The Claude agent, day plan, skill roadmaps and QR agent call Claude through **Vercel AI Gateway** (`anthropic/claude-sonnet-5.5`). On Vercel the app signs in to the gateway automatically, so no key is needed. Usage comes out of your Vercel AI Gateway credits (Vercel → AI Gateway shows the balance; free credits may ask for a card on file). To use your own Anthropic key instead, set `ANTHROPIC_API_KEY`.

### 4. Run locally
```bash
cp .env.example .env.local   # fill in the keys
npm install
npm run dev                  # http://localhost:3000
```

### 5. Deploy to Vercel
```bash
npm i -g vercel
vercel                       # first deploy, links the project
# add the same env vars: Vercel → Project → Settings → Environment Variables
vercel --prod
```
Then add your production URL in Clerk (*Domains*) when you switch Clerk to a production instance.

## Gmail & Google Drive for the AI assistant (read-only)
The assistant can search and read your email and Drive files (it can't send, delete or edit). Clerk's built-in development Google login can't grant these permissions, so this uses your own Google login keys:
1. https://console.cloud.google.com → create a project → **APIs & Services → Library**: enable **Gmail API** and **Google Drive API**.
2. **Google Auth Platform → Branding/Audience**: External, app name "Yugi HQ", add your own Gmail under **Test users** (personal use stays in Testing mode; no Google review needed).
3. **Data Access → Add scopes**: `.../auth/gmail.readonly` and `.../auth/drive.readonly`.
4. **Clients → Create client → Web application**. Clerk shows the redirect URI to paste in step 5.
5. Clerk Dashboard → **SSO connections → Google** → turn on **Use custom credentials**, paste the Google Client ID/secret, copy Clerk's **Authorized redirect URI** back into the Google client.
6. In the app: **Socials → Connect Gmail & Drive**, approve on Google. Then ask the assistant things like "find the internship offer email" or "summarise my pitch deck doc".

Email and file text that the assistant reads is sent to Anthropic's API to write its answer.

## QR contact card
**Contacts → My QR** shows your personal QR code. People scan it, see your card (only the fields you fill in), can save your contact to their phone, and send theirs. Their details land in your Contacts with a follow-up in 2 days, and the app tells you how many new ones arrived. **Turn off this QR & make a new one** stops the old code working. The public page is `/c/<token>`.

## Claude QR agent
When someone scans your QR, a Claude agent chats with them for you: it says hello, learns who they are, what they're building and how to reach them, answers simple questions from your card, and saves them to your Contacts with a short summary ("Chatted with your QR agent"). They can switch to a plain form at any time, and the page falls back to the form automatically if the AI key is missing or the agent is busy.
In **Contacts → My QR**, turn the agent on or off and write its instructions (for example "we're hiring a React intern; ask investors about cheque size"). Visitors see what the agent says, so keep private details out. Each QR link is limited to 120 agent messages an hour to keep AI costs bounded. Uses Claude through Vercel AI Gateway.

## AI day plan
When you open **Today**, the AI builds a time-blocked plan for the rest of the day. It works around your meetings, the most urgent deadlines, follow-ups, a learning block from your skill roadmaps, and bill/budget nudges. Add single blocks or the whole plan to your tasks or Google Calendar, or tap **Re-plan**.

## Skill roadmaps
**College → + New skill**: name a skill, goal, level, hours a week and target date, and the AI builds a week-by-week roadmap with named resources and mini-projects (or create it empty). Tick steps off, see if you're behind schedule, and **Schedule next step** to add it to this week's tasks. The assistant can also make one: "make me a 10-week DSA roadmap".

## CSV import
Tasks, College, Contacts and Money each have an **Import CSV** button.
- **Bank/UPI statements:** Date + Narration/Description + Amount, or separate Debit/Withdrawal and Credit/Deposit columns. Dates in DD/MM/YYYY, YYYY-MM-DD or "09 Dec 2026". Categories are guessed from the description, and duplicates are skipped.
- **Contacts:** Name (or First/Last), Company, Role, Tag, Phone, Email, LinkedIn, Met at, Follow up, Notes. Google Contacts and LinkedIn exports work.
- **Tasks/assignments/meetings:** Kind, Title, Due/Date, Time, Course/With, Priority, Notes.

Each import shows a preview and which columns it matched before anything is saved.

## How data is stored
- `items`: one row per task, meeting, assignment, idea, contact, transaction, subscription or goal (`kind` + `data` jsonb)
- `settings`: one row per user (budgets, social handles, weekly focus, cash)
- `transactions` view: money as proper columns, for SQL or reporting

The app also keeps a copy of your data on each device, so it opens instantly. When you come back to the app, it fetches the latest data from Supabase.

## Files
```
app/layout.tsx              ClerkProvider, fonts, iPhone web-app meta
app/page.tsx                Tiger launch page
app/sign-in, app/sign-up    Clerk pages inside the tiger shell
app/app/page.tsx            The app (client)
app/api/assistant/route.ts  Anthropic proxy (auth-checked)
components/HQ.tsx           Boots the app: Supabase client with Clerk token, UserButton
components/markup.ts        App HTML (header, sheets, tab bar)
public/hq-app.js            App logic: views, CSV import, money, contacts, assistant tool loop
app/hq.css                  Red & white theme
proxy.ts                    Clerk route protection (Next.js 16)
supabase/schema.sql         Tables + RLS
```
