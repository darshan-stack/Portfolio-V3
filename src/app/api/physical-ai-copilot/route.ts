import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({ task: z.string().trim().min(8).max(600) });
const missionSchema = z.object({
  title: z.string().min(3).max(80),
  summary: z.string().min(10).max(400),
  steps: z.array(z.string().min(5).max(240)).min(3).max(7),
  safetyChecks: z.array(z.string().min(5).max(220)).min(2).max(5),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

export async function POST(request: NextRequest) {
  try {
    const { task } = requestSchema.parse(await request.json());
    const apiKey = process.env.PEKPIK_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "AI provider is not configured." }, { status: 503 });

    // PEKPIK exposes an OpenAI-compatible API. Keep credentials server-side.
    const baseUrl = (process.env.PEKPIK_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
    const model = process.env.PEKPIK_CHAT_MODEL || process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        temperature: 0.35,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content: "You are a robotics mission-planning explainer for a browser-based educational workspace. Return only JSON with title, summary, steps (3-7 concise strings), safetyChecks (2-5 concise strings), and difficulty (Beginner, Intermediate, or Advanced). Explain a high-level educational plan only. Never claim to have run a simulator, checked actual reachability, collision geometry, calibration, or hardware. Include practical safety checks and clearly distinguish assumptions. Do not provide instructions for weapons or harmful autonomous systems.",
          },
          { role: "user", content: task },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) {
      const raw = await response.text();
      let providerMessage = "";
      try {
        const providerPayload = JSON.parse(raw);
        providerMessage = providerPayload?.error?.message || providerPayload?.message || "";
      } catch {
        providerMessage = raw;
      }
      // Return a short, credential-safe diagnostic so the UI can show the actual provider failure.
      providerMessage = String(providerMessage).replace(/Bearer\\s+\\S+/gi, "[redacted]").replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]").slice(0, 240);
      console.error("Physical AI provider rejected request:", response.status, providerMessage || "No provider detail");
      return NextResponse.json(
        { error: "AI provider rejected the request.", code: `PROVIDER_HTTP_${response.status}`, detail: providerMessage || "No error details were returned by the provider." },
        { status: response.status === 429 ? 429 : 502 },
      );
    }
    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      console.error("Physical AI provider response did not contain message content.");
      return NextResponse.json({ error: "AI provider returned an unexpected response.", code: "PROVIDER_EMPTY_CONTENT" }, { status: 502 });
    }
    let parsedContent: unknown;
    try {
      parsedContent = JSON.parse(content);
    } catch {
      console.error("Physical AI provider returned non-JSON mission content.");
      return NextResponse.json({ error: "AI provider returned an invalid mission format.", code: "PROVIDER_INVALID_JSON" }, { status: 502 });
    }
    const validation = missionSchema.safeParse(parsedContent);
    if (!validation.success) {
      console.error("Physical AI provider mission schema validation failed.");
      return NextResponse.json({ error: "AI provider response did not match the mission format.", code: "PROVIDER_SCHEMA_MISMATCH" }, { status: 502 });
    }
    return NextResponse.json({ mission: validation.data });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) return NextResponse.json({ error: "Invalid mission request or response." }, { status: 400 });
    console.error("Physical AI Copilot failed:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Mission planning is temporarily unavailable." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
