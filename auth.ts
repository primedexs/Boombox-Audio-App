import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

export type SessionUser = { id: string; role: "SUPER_ADMIN" | "ADMIN" | "USER"; name: string };
declare global { namespace Express { interface Request { user?: SessionUser } } }

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { sub: string };
    const user = await db.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) return res.status(401).json({ error: "Account inactive" });
    req.user = { id: user.id, role: user.role, name: user.name };
    next();
  } catch { return res.status(401).json({ error: "Invalid token" }); }
}

export function allowRoles(...roles: SessionUser["role"][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: "Insufficient permissions" });
    next();
  };
}
