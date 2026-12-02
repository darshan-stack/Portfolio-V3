# Chess with Darshan — infrastructure and operations

The feature provides asynchronous games: each visitor browser has a separate persisted game.
Darshan is always White, visitors are always Black. New games start after Darshan's automatic
1.e4 opening so a visitor can make the first move immediately.

## Current connected infrastructure

- Supabase project ref: `acoahdpbfsojeiuedyxi`
- Region: `ap-southeast-1`
- Edge Function: `chess` (deployed, JWT verification disabled; guarded by a private server-to-server secret)
- Vercel project: `portfolio-v3`
- Vercel API proxy: `/api/chess`
- Public visitor page: `/chess`
- Private owner dashboard: `/chess/admin`

## Required Vercel environment variables

Set for Production, Preview and Development:

- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key
- `CHESS_INTERNAL_SECRET` — private random server-to-server key; never add a `NEXT_PUBLIC_` prefix
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — public Web Push VAPID key

The Supabase Edge Function reads the built-in `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` runtime secrets provided by Supabase. The service-role key is
not stored in Vercel or exposed to the browser.

The private VAPID key, admin password hash, and SHA-256 hash of the internal secret are
stored in `public.chess_runtime_config`. RLS is enabled and table access is revoked from
`anon` and `authenticated`; only the Edge Function's service role can read them.

## Web Push

1. Open `/chess/admin` in the browser/device where you want to receive alerts.
2. Sign in with the owner password.
3. Click **Enable push alerts** and allow browser notifications.
4. Visitors can optionally click **Notify me on my turn** from their own game.

Push notifications require HTTPS, a compatible browser, and permission. On iPhone/iPad,
add the site to the Home Screen before enabling Web Push. A browser subscription belongs to
that device/browser profile; repeat the opt-in on each device where you want alerts.

## Admin access

The admin password is provisioned in the Supabase runtime config and is not stored in Git.
Change the initial owner password before production launch. The login endpoint creates a
30-day random session stored only as a hash in `chess_admin_sessions`; the browser receives
an HttpOnly, Secure (on HTTPS), SameSite=Strict cookie scoped to `/api/chess`.

## Database setup for a fresh project

Run `supabase/chess-schema.sql` in the Supabase SQL Editor. Then securely provision the
`chess_runtime_config` singleton with:
- SHA-256 hex digest of the server-to-server `CHESS_INTERNAL_SECRET`
- SHA-256 hex digest of the initial owner password
- VAPID public and private keys
- A VAPID subject (a `mailto:` contact address or an HTTPS site URL)

Never commit these values to Git. The current connected project already has its singleton
provisioned.

## Security and behavior notes

- Visitor session tokens are generated in the browser; only their SHA-256 hashes are stored.
- Server-side `chess.js` validates every move before it is persisted.
- Optimistic version checks reject overlapping/stale moves.
- Visitor game queries require the matching anonymous token; admin actions require a valid
  HttpOnly owner session.
- Supabase tables have RLS enabled and no direct public policies.
- Vercel is the only public-facing API proxy; the internal secret is sent server-to-server.
