import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { db } from "./db.js";
import { requireAuth, allowRoles } from "./auth.js";
import { whatsappWebhookGet, whatsappWebhookPost } from "./whatsapp.js";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120 }));
const port = Number(process.env.PORT || 3000);

app.get("/health", (_req, res) => res.json({ ok: true, service: "boombox-audio-api" }));

app.post("/api/auth/login", async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });
  const user = await db.user.findUnique({ where: { email: body.data.email.toLowerCase() } });
  if (!user || !user.active || !(await bcrypt.compare(body.data.password, user.passwordHash))) return res.status(401).json({ error: "Email or password incorrect" });
  const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: user.id, expiresIn: "12h" });
  res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
});

app.get("/api/audios", async (req, res) => {
  const q = String(req.query.q || "").trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const take = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
  const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { assetId: { contains: q } }, { creatorName: { contains: q, mode: "insensitive" as const } }] } : {};
  const [items, total] = await Promise.all([
    db.audio.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
    db.audio.count({ where })
  ]);
  res.json({ items, page, limit: take, total });
});

app.get("/api/audios/:assetId", async (req, res) => {
  const item = await db.audio.findUnique({ where: { assetId: req.params.assetId } });
  if (!item) return res.status(404).json({ error: "Audio not found" });
  res.json(item);
});

const audioInput = z.object({
  assetId: z.string().regex(/^\d{1,30}$/),
  name: z.string().trim().min(1).max(200),
  creatorName: z.string().max(120).optional(),
  category: z.string().max(80).optional(),
  status: z.enum(["PENDING", "VERIFIED", "RESTRICTED", "UNAVAILABLE", "UNKNOWN"]).optional()
});

app.post("/api/admin/audios", requireAuth, allowRoles("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const parsed = audioInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const item = await db.audio.upsert({
    where: { assetId: parsed.data.assetId },
    create: { ...parsed.data, source: "MANUAL" },
    update: { ...parsed.data, source: "MANUAL" }
  });
  await db.auditLog.create({ data: { actorId: req.user!.id, action: "UPSERT_AUDIO", target: item.assetId } });
  res.status(201).json(item);
});

app.post("/api/admin/audios/import-csv", requireAuth, allowRoles("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const csv = z.object({ csv: z.string().min(1).max(2_000_000) }).safeParse(req.body);
  if (!csv.success) return res.status(400).json({ error: "Provide CSV text in field 'csv'" });
  try {
    const rows = parse(csv.data.csv, { columns: true, skip_empty_lines: true, trim: true, bom: true }) as Record<string,string>[];
    let imported = 0;
    for (const row of rows) {
      const parsed = audioInput.safeParse({ assetId: row.assetId, name: row.name, creatorName: row.creatorName || undefined, category: row.category || undefined });
      if (!parsed.success) continue;
      await db.audio.upsert({ where: { assetId: parsed.data.assetId }, create: { ...parsed.data, source: "MANUAL" }, update: { ...parsed.data, source: "MANUAL" } });
      imported++;
    }
    await db.auditLog.create({ data: { actorId: req.user!.id, action: "IMPORT_AUDIO_CSV", detail: { imported } } });
    res.json({ imported, received: rows.length });
  } catch { res.status(400).json({ error: "Could not parse CSV" }); }
});

app.post("/api/admin/users", requireAuth, allowRoles("SUPER_ADMIN"), async (req, res) => {
  const parsed = z.object({ name: z.string().min(1).max(100), email: z.string().email(), password: z.string().min(12), role: z.enum(["ADMIN", "USER"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const user = await db.user.create({ data: { ...parsed.data, email: parsed.data.email.toLowerCase(), passwordHash: await bcrypt.hash(parsed.data.password, 12) } });
  await db.auditLog.create({ data: { actorId: req.user!.id, action: "CREATE_USER", target: user.id } });
  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

app.get("/webhooks/whatsapp", whatsappWebhookGet);
app.post("/webhooks/whatsapp", whatsappWebhookPost);

app.listen(port, () => console.log(`Boombox API listening on :${port}`));
