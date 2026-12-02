import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COOKIE = 'chess_admin_session';
const COOKIE_AGE = 60 * 60 * 24 * 30;

export async function POST(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const internalSecret = process.env.CHESS_INTERNAL_SECRET;
  if (!url || !publishableKey || !internalSecret) {
    return NextResponse.json({ error: 'Chess backend is not configured yet.' }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    apikey: publishableKey,
    'x-chess-internal-secret': internalSecret,
  };
  const visitorToken = request.headers.get('x-visitor-token');
  if (visitorToken) headers['x-visitor-token'] = visitorToken;
  const adminSession = request.cookies.get(COOKIE)?.value;
  if (adminSession) headers['x-admin-session'] = adminSession;

  try {
    const endpoint = url.replace(/\/$/, '') + '/functions/v1/chess';
    const upstream = await fetch(endpoint, {
      method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store',
    });
    const result = await upstream.json().catch(() => ({ error: 'Chess service returned an invalid response.' }));

    if (body.action === 'admin-login' && upstream.ok && typeof result.sessionToken === 'string') {
      const response = NextResponse.json({ ok: true, expiresAt: result.expiresAt });
      response.cookies.set(COOKIE, result.sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/chess',
        maxAge: COOKIE_AGE,
      });
      return response;
    }

    if (body.action === 'admin-logout') {
      const response = NextResponse.json({ ok: true });
      response.cookies.set(COOKIE, '', {
        httpOnly: true, secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict', path: '/api/chess', maxAge: 0,
      });
      return response;
    }
    return NextResponse.json(result, { status: upstream.status });
  } catch (error) {
    console.error('Chess API proxy failed:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to reach the chess service.' }, { status: 502 });
  }
}
