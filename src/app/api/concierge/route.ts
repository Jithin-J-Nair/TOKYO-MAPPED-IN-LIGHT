import { z } from "zod";
import { mockConcierge, poiContextJson } from "@/lib/llm";
import type { Lang } from "@/content/types";

export const runtime = "edge";

const bodySchema = z.object({
  query: z.string().min(1).max(500),
  lang: z.enum(["ja", "en"]),
});

const buckets = new Map<string, { tokens: number; updated: number }>();

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(ip) ?? { tokens: 10, updated: now };
  const elapsed = (now - bucket.updated) / 1000;
  bucket.tokens = Math.min(10, bucket.tokens + elapsed * (10 / 60));
  bucket.updated = now;
  if (bucket.tokens < 1) {
    buckets.set(ip, bucket);
    return false;
  }
  bucket.tokens -= 1;
  buckets.set(ip, bucket);
  return true;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "anon";
  if (!rateLimit(ip)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const { query, lang } = parsed.data;
  const openai = process.env.OPENAI_API_KEY;
  const anthropic = process.env.ANTHROPIC_API_KEY;

  const system = `You are a Tokyo geography concierge for a WebGL experience. Answer ONLY from the provided verified landmark list. Never invent opening hours, prices, ratings, addresses, or venues that are not in the list. If asked for hours/prices, say they are unverified and recommend official sources. Distinguish verified geographic facts from suggestions. Reply in ${lang}. Return JSON: {"answer": string, "poiIds": string[], "routeOrder": string[]}. Landmark data: ${poiContextJson()}`;

  try {
    if (openai) {
      const model = process.env.LLM_MODEL || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openai}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: query },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices: { message: { content: string } }[];
        };
        const content = JSON.parse(data.choices[0]?.message?.content || "{}") as {
          answer?: string;
          poiIds?: string[];
          routeOrder?: string[];
        };
        return Response.json({
          answer: content.answer ?? "",
          poiIds: content.poiIds ?? [],
          routeOrder: content.routeOrder ?? content.poiIds ?? [],
          mode: "openai",
        });
      }
    } else if (anthropic) {
      const model = process.env.LLM_MODEL || "claude-3-5-haiku-latest";
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": anthropic,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: 600,
          system,
          messages: [{ role: "user", content: query }],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          content: { type: string; text?: string }[];
        };
        const text = data.content.find((c) => c.type === "text")?.text || "{}";
        const match = text.match(/\{[\s\S]*\}/);
        const content = JSON.parse(match?.[0] || "{}") as {
          answer?: string;
          poiIds?: string[];
          routeOrder?: string[];
        };
        return Response.json({
          answer: content.answer ?? "",
          poiIds: content.poiIds ?? [],
          routeOrder: content.routeOrder ?? content.poiIds ?? [],
          mode: "anthropic",
        });
      }
    }
  } catch {
    // fall through to mock — never log user input
  }

  const mock = mockConcierge(query, lang as Lang);
  return Response.json(mock);
}
