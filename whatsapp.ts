import type { Request, Response } from "express";
import { db } from "./db.js";

export function whatsappWebhookGet(req: Request, res: Response) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
}

async function sendWhatsAppText(to: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  if (!token || !phoneId) throw new Error("WhatsApp Cloud API credentials are not configured");
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } })
  });
  if (!response.ok) throw new Error(`WhatsApp send failed: ${response.status}`);
}

export async function whatsappWebhookPost(req: Request, res: Response) {
  // Acknowledge quickly; production should verify X-Hub-Signature-256 using META_APP_SECRET.
  res.sendStatus(200);
  try {
    const messages = req.body?.entry?.flatMap((e: any) => e.changes || [])
      ?.flatMap((c: any) => c.value?.messages || []) || [];
    for (const message of messages) {
      if (message.type !== "text" || !message.from) continue;
      const query = String(message.text?.body || "").trim().replace(/^!search\s*/i, "");
      if (!query || query.length > 100) {
        await sendWhatsAppText(message.from, "Ketik: !search nama audio atau ID Roblox.");
        continue;
      }
      const items = await db.audio.findMany({
        where: { OR: [
          { name: { contains: query, mode: "insensitive" } },
          { assetId: { contains: query } }
        ] },
        take: 5,
        orderBy: { createdAt: "desc" }
      });
      const reply = items.length
        ? "Hasil pencarian Boombox Audio:\n" + items.map((a, i) => `${i + 1}. ${a.name}\nID: ${a.assetId}\nStatus: ${a.status}`).join("\n\n")
        : `Belum ada audio yang cocok dengan: ${query}`;
      await sendWhatsAppText(message.from, reply);
    }
  } catch (error) {
    // Log safely; never print access tokens or message content.
    console.error("WhatsApp webhook processing failed", error instanceof Error ? error.message : "unknown");
  }
}
