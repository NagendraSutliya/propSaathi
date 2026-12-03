import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.agent.count();
  if (count > 0) {
    console.log(`Database already has ${count} agent(s); skipping auto-seed.`);
    return;
  }
  console.log("Empty database detected; running initial Hathoj & Jaipur seed...");
  await import("./seed.js");
}

main()
  .catch((err) => {
    console.error("Auto-seed check failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
