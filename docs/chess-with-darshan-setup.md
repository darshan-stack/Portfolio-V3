# Chess with Darshan — setup

This feature is asynchronous: every visitor gets a separate saved game, visitors are Black,
Darshan is always White, and neither player needs to be online at the same time.

## Infrastructure required before enabling the feature

1. Create a Supabase project and run `supabase/chess-schema.sql` in its SQL Editor.
2. Install the runtime packages from the repository root:
   `bun add chess.js web-push`
   Commit the resulting `package.json` and `bun.lock` changes together.
3. Generate VAPID keys with:
   `bunx web-push generate-vapid-keys`
4. Add these Vercel environment variables (Production, Preview and Development):
   - `SUPABASE_URL` — Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — service-role key (server only; never NEXT_PUBLIC)
   - `CHESS_ADMIN_PASSWORD` — long random admin password
   - `CHESS_SESSION_SECRET` — independent random secret, at least 32 bytes
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — VAPID public key
   - `VAPID_PRIVATE_KEY` — VAPID private key (server only)
   - `VAPID_SUBJECT` — mailto contact, e.g. mailto:you@example.com

## Push notification behavior

The owner must open /chess/admin on the device/browser where notifications are wanted,
allow notifications, and subscribe. Visitors can optionally allow notifications on their
own device to receive a push when Darshan replies. Push requires HTTPS and a supported
browser; iOS requires the site to be added to the Home Screen before web push is available.

## Security requirements

- Do not expose the Supabase service-role key, VAPID private key, admin password or session
  secret to the browser.
- Do not add public Supabase policies for either table.
- Admin APIs must verify a signed, HttpOnly, Secure, SameSite cookie.
- Visitor APIs must identify games using a high-entropy anonymous token; store only its hash.
- Validate all chess moves on the server with chess.js before updating FEN/PGN.
- Use a conditional update/version check to prevent two simultaneous requests overwriting
  the same move.
- Rate-limit game creation and move APIs before public launch.
