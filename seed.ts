import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/db.js";

async function main() {
  const name = process.env.BOOTSTRAP_ADMIN_NAME || "BX ADMIN";
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !password || password === "CHANGE_THIS_BEFORE_RUNNING") {
    throw new Error("Set BOOTSTRAP_ADMIN_EMAIL and a strong BOOTSTRAP_ADMIN_PASSWORD before seeding.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.user.upsert({
    where: { email: email.toLowerCase() },
    create: { name, email: email.toLowerCase(), passwordHash, role: "SUPER_ADMIN" },
    update: { name, passwordHash, role: "SUPER_ADMIN", active: true }
  });
  console.log(`Super admin ${name} bootstrapped.`);
}
main().finally(() => db.$disconnect());
