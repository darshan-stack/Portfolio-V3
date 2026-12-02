import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { Chess } from "npm:chess.js@1.4.0";
import * as webpush from "npm:web-push@4.0.0";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const FIELDS = "id,fen,pgn,moves,turn,status,last_move_by,last_move_at,created_at,updated_at,version";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256(value: string) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
async function getConfig() {
  const { data, error } = await db.from("chess_runtime_config").select("*").eq("id", "singleton").single();
  if (error || !data) throw new Error("Chess backend is not configured.");
  return data;
}
async function requireAdmin(token: string | null) {
  if (!token) return false;
  const tokenHash = await sha256(token);
  const { data } = await db.from("chess_admin_sessions").select("id").eq("token_hash", tokenHash).gt("expires_at", new Date().toISOString()).maybeSingle();
  return Boolean(data);
}
function cleanGame(game: any) {
  if (!game) return null;
  const { visitor_token_hash: _secret, ...safe } = game;
  return safe;
}
async function sendPush(config: any, owner: "darshan" | "visitor", gameId: string | null, payload: Record<string, unknown>) {
  let query = db.from("chess_push_subscriptions").select("id,endpoint,subscription").eq("owner", owner);
  query = owner === "darshan" ? query.is("game_id", null) : query.eq("game_id", gameId);
  const { data: subscriptions } = await query;
  if (!subscriptions?.length) return { sent: 0 };
  webpush.setVapidDetails(config.vapid_subject, config.vapid_public_key, config.vapid_private_key);
  let sent = 0;
  for (const item of subscriptions) {
    try {
      await webpush.sendNotification(item.subscription, JSON.stringify(payload), { TTL: 3600, urgency: "high" });
      sent++;
    } catch (error) {
      const statusCode = (error as any)?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await db.from("chess_push_subscriptions").delete().eq("id", item.id);
      }
      console.error("Chess push failed", statusCode ?? "unknown");
    }
  }
  return { sent };
}
async function getVisitorGame(token: string | null) {
  if (!token || token.length < 32 || token.length > 256) return null;
  const tokenHash = await sha256(token);
  const { data } = await db.from("chess_games").select(FIELDS).eq("visitor_token_hash", tokenHash).maybeSingle();
  return data;
}
async function moveGame(gameId: string, side: "w" | "b", from: string, to: string, promotion: string, actor: "visitor" | "darshan", config: any) {
  const { data: current, error: readError } = await db.from("chess_games").select("*").eq("id", gameId).single();
  if (readError || !current) return { error: "Game not found.", status: 404 };
  if (current.status !== "active") return { error: "This game has finished.", status: 409 };
  if (current.turn !== side) return { error: "It is not your turn.", status: 409 };
  const chess = new Chess(current.fen || INITIAL_FEN);
  let move: any;
  try { move = chess.move({ from, to, promotion: ["q", "r", "b", "n"].includes(promotion) ? promotion : "q" }); }
  catch { move = null; }
  if (!move) return { error: "Illegal chess move.", status: 400 };
  const updated = {
    fen: chess.fen(),
    pgn: chess.pgn(),
    moves: chess.history({ verbose: true }).map((m: any) => ({ san: m.san, from: m.from, to: m.to, color: m.color, promotion: m.promotion ?? null })),
    turn: chess.turn(),
    status: chess.isCheckmate() ? "checkmate" : chess.isDraw() ? "draw" : "active",
    last_move_by: actor,
    last_move_at: new Date().toISOString(),
    version: current.version + 1,
    updated_at: new Date().toISOString(),
  };
  const { data: saved, error: saveError } = await db.from("chess_games").update(updated).eq("id", gameId).eq("version", current.version).eq("turn", side).select(FIELDS).maybeSingle();
  if (saveError || !saved) return { error: "This game changed in another tab. Refresh and try again.", status: 409 };
  const notification = actor === "visitor"
    ? { title: "Your chess opponent moved", body: "A visitor has made a move. Open Chess with Darshan to reply.", url: "/chess/admin", tag: "chess-darshan" }
    : { title: "Darshan played a move", body: "It's your turn in Chess with Darshan.", url: "/chess", tag: "chess-visitor-" + gameId };
  let push = { sent: 0 };
  try {
    push = await sendPush(config, actor === "visitor" ? "darshan" : "visitor", actor === "visitor" ? null : gameId, notification);
  } catch (error) {
    console.error("Chess move saved but push delivery failed:", error instanceof Error ? error.message : "unknown");
  }
  return { game: saved, push };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const config = await getConfig();
    const internal = req.headers.get("x-chess-internal-secret") ?? "";
    const internalHash = await sha256(internal);
    if (!internal || !safeEqual(internalHash, config.internal_secret_hash)) return json({ error: "Unauthorized backend request." }, 401);
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "visitor-count") {
      const visitorId = String(body.visitorId ?? "");
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(visitorId)) {
        return json({ error: "Invalid visitor identifier." }, 400);
      }

      const { error: insertError } = await db
        .from("site_visitors")
        .upsert({ visitor_id: visitorId }, {
          onConflict: "visitor_id",
          ignoreDuplicates: true,
        });
      if (insertError) throw insertError;

      const { count, error: countError } = await db
        .from("site_visitors")
        .select("visitor_id", { count: "exact", head: true });
      if (countError) throw countError;

      return json({ totalVisitors: count ?? 0 });
    }
    const visitorToken = req.headers.get("x-visitor-token");
    const adminToken = req.headers.get("x-admin-session");
    const isAdmin = await requireAdmin(adminToken);

    if (action === "admin-login") {
      const password = String(body.password ?? "");
      const passwordHash = await sha256(password);
      if (!safeEqual(passwordHash, config.admin_password_hash)) return json({ error: "Incorrect admin password." }, 401);
      const sessionToken = randomToken();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await db.from("chess_admin_sessions").insert({ token_hash: await sha256(sessionToken), expires_at: expiresAt });
      if (error) throw error;
      return json({ ok: true, sessionToken, expiresAt });
    }

    if (action === "admin-logout") {
      if (adminToken) await db.from("chess_admin_sessions").delete().eq("token_hash", await sha256(adminToken));
      return json({ ok: true });
    }

    if (action === "start") {
      const token = visitorToken ?? "";
      if (token.length < 32 || token.length > 256) return json({ error: "Invalid visitor session." }, 400);
      const tokenHash = await sha256(token);
      const { error: createError } = await db.from("chess_games").upsert({ visitor_token_hash: tokenHash }, { onConflict: "visitor_token_hash", ignoreDuplicates: true });
      if (createError) throw createError;
      const { data: game, error } = await db.from("chess_games").select(FIELDS).eq("visitor_token_hash", tokenHash).single();
      if (error) throw error;
      return json({ game });
    }

    if (action === "get") {
      const game = await getVisitorGame(visitorToken);
      return game ? json({ game }) : json({ error: "No game found for this browser yet." }, 404);
    }

    if (action === "admin-status") {
      if (!isAdmin) return json({ authenticated: false }, 200);
      return json({ authenticated: true });
    }

    if (action === "admin-games") {
      if (!isAdmin) return json({ error: "Admin sign-in required." }, 401);
      const { data, error } = await db.from("chess_games").select(FIELDS).order("updated_at", { ascending: false }).limit(250);
      if (error) throw error;
      return json({ games: data ?? [] });
    }

    if (action === "legal") {
      const adminGame = body.gameId ? String(body.gameId) : null;
      const useAdmin = Boolean(isAdmin && adminGame);
      const game = useAdmin
        ? (await db.from("chess_games").select(FIELDS).eq("id", adminGame).single()).data
        : await getVisitorGame(visitorToken);
      if (!game) return json({ error: "Game not found." }, 404);
      const side = useAdmin ? "w" : "b";
      if (game.turn !== side || game.status !== "active") return json({ moves: [] });
      const chess = new Chess(game.fen);
      const moves = chess.moves({ square: String(body.square ?? ""), verbose: true }).map((m: any) => ({ from: m.from, to: m.to, promotion: m.promotion ?? null }));
      return json({ moves });
    }

    if (action === "visitor-move" || action === "admin-move") {
      const gameId = String(body.gameId ?? "");
      const adminMove = action === "admin-move";
      if (adminMove && !isAdmin) return json({ error: "Admin sign-in required." }, 401);
      if (!adminMove) {
        const game = await getVisitorGame(visitorToken);
        if (!game || game.id !== gameId) return json({ error: "Game not found." }, 404);
      }
      const result = await moveGame(gameId, adminMove ? "w" : "b", String(body.from ?? ""), String(body.to ?? ""), String(body.promotion ?? "q"), adminMove ? "darshan" : "visitor", config);
      return "error" in result ? json({ error: result.error }, result.status) : json(result);
    }

    if (action === "subscribe") {
      const owner = body.owner === "darshan" ? "darshan" : "visitor";
      let gameId: string | null = null;
      if (owner === "darshan") {
        if (!isAdmin) return json({ error: "Admin sign-in required." }, 401);
      } else {
        const game = await getVisitorGame(visitorToken);
        gameId = game?.id ?? null;
        if (!gameId) return json({ error: "Start a game before subscribing." }, 400);
      }
      const subscription = body.subscription;
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return json({ error: "Invalid push subscription." }, 400);
      const { error } = await db.from("chess_push_subscriptions").upsert({
        owner, game_id: gameId, endpoint: subscription.endpoint, subscription,
      }, { onConflict: "endpoint" });
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("Chess function error:", error instanceof Error ? error.message : "unknown");
    return json({ error: "Chess service temporarily unavailable." }, 500);
  }
});
