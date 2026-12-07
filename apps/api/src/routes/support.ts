// Public support chat endpoint for the marketing site (POST /support/chat, same-origin via /api on the site).
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { answer, SUPPORT_EMAIL } from "../lib/support-chat";
import { hit } from "./forms";

export const support = new Hono<AppEnv>();

const input = z.object({
  lang: z.enum(["en", "pt"]).default("en"),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) })).min(1).max(20),
});

support.post("/chat", async (c) => {
  const b = input.safeParse(await c.req.json().catch(() => null));
  if (!b.success || b.data.messages.at(-1)?.role !== "user") return c.json({ error: "Send the conversation with the visitor's question last." }, 400);
  const pt = b.data.lang === "pt";
  const busy = pt ? `O chat está com muita procura agora. Escreva para ${SUPPORT_EMAIL} que respondemos em até 1 dia útil.` : `The chat is busy right now. E-mail ${SUPPORT_EMAIL} and we'll reply within 1 business day.`;
  // Only a hash of the network address is counted (privacy policy: no raw IPs kept).
  const raw = new TextEncoder().encode(`nm-support:${c.req.header("cf-connecting-ip") ?? "unknown"}`);
  const ip = [...new Uint8Array(await crypto.subtle.digest("SHA-256", raw))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
  // Per-visitor and whole-site daily caps keep the AI inside its free allowance.
  if (!(await hit(c.env, `support-chat:ip:${ip}`, 30, 3_600_000)) || !(await hit(c.env, "support-chat:all", 500, 86_400_000))) return c.json({ reply: busy, sources: [], limited: true }, 429);
  try {
    const r = await answer(c.env, b.data.messages, pt);
    return c.json({ reply: r.reply || busy, sources: r.sources });
  } catch (e) {
    console.log(JSON.stringify({ level: "warn", support_chat: String(e).slice(0, 300) }));
    return c.json({ reply: busy, sources: [] }, 200);
  }
});
