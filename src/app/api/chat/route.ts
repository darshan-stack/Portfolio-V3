import { systemPrompt } from '@/config/ChatPrompt';
import { NextRequest, NextResponse } from 'next/server';
import * as z from 'zod';

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    parts: z.array(z.object({ text: z.string().max(4000) })).max(12),
  })).max(10).optional().default([]),
});

function getClientIP(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

function checkRateLimit(clientIP: string) {
  const now = Date.now();
  const clientData = rateLimitStore.get(clientIP);
  if (!clientData || now > clientData.resetTime) {
    const resetTime = now + RATE_LIMIT_WINDOW;
    rateLimitStore.set(clientIP, { count: 1, resetTime });
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetTime };
  }
  if (clientData.count >= RATE_LIMIT_MAX_REQUESTS) return { allowed: false, remaining: 0, resetTime: clientData.resetTime };
  clientData.count++;
  rateLimitStore.set(clientIP, clientData);
  return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - clientData.count, resetTime: clientData.resetTime };
}

function rateLimitHeaders(remaining: number, resetTime: number) {
  return {
    'X-RateLimit-Limit': RATE_LIMIT_MAX_REQUESTS.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': Math.ceil(resetTime / 1000).toString(),
  };
}

export async function POST(request: NextRequest) {
  try {
    const rateLimit = checkRateLimit(getClientIP(request));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.', retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000) },
        { status: 429, headers: rateLimitHeaders(rateLimit.remaining, rateLimit.resetTime) },
      );
    }

    const validatedData = chatSchema.parse(await request.json());
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('Chat API unavailable: provider credentials are not configured.');
      return NextResponse.json({ error: 'AI assistant is temporarily unavailable.' }, { status: 503 });
    }

    const messages = [
      { role: 'system', content: systemPrompt },
      ...validatedData.history.map((msg) => ({
        role: msg.role === 'model' ? 'assistant' : msg.role,
        content: msg.parts.map((part) => part.text).join('\n'),
      })),
      { role: 'user', content: validatedData.message },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
        messages, stream: true, max_tokens: 512, temperature: 0.7,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      console.error('Chat provider request failed:', { status: response.status, statusText: response.statusText });
      return NextResponse.json(
        { error: 'AI assistant could not complete the request. Please try again.' },
        { status: response.status === 429 ? 429 : 502, headers: rateLimitHeaders(rateLimit.remaining, rateLimit.resetTime) },
      );
    }

    if (!response.body) {
      console.error('Chat provider returned an empty response body.');
      return NextResponse.json({ error: 'AI assistant returned an empty response.' }, { status: 502 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = response.body.getReader();
    let buffer = '';

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const data = line.slice(6).trim();
              if (!data || data === '[DONE]') continue;
              try {
                const parsed = JSON.parse(data);
                const text = parsed.choices?.[0]?.delta?.content;
                if (typeof text === 'string' && text.length) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
              } catch {
                // Ignore malformed provider frames; never echo raw provider data to the client.
              }
            }
          }
          controller.enqueue(encoder.encode('data: {"done":true}\n\n'));
          controller.close();
        } catch (error) {
          console.error('Chat stream interrupted:', error instanceof Error ? error.name : 'unknown');
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'The response stream was interrupted. Please try again.' })}\n\n`));
          controller.close();
        } finally {
          reader.releaseLock();
        }
      },
      cancel() { reader.cancel().catch(() => undefined); },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        ...rateLimitHeaders(rateLimit.remaining, rateLimit.resetTime),
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid request data.' }, { status: 400 });
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
    console.error('Chat API request failed:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
