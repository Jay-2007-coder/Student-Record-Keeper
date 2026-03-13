import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedAdmin() {
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, "admin@school.com")).limit(1);
  
  if (existing.length > 0) {
    console.log("Admin user already exists");
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash("admin123", 10);
  await db.insert(usersTable).values({
    email: "admin@school.com",
    passwordHash,
    name: "Admin",
    role: "admin",
  });

  console.log("Admin user created: admin@school.com / admin123");
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
