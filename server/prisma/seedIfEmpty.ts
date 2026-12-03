import "dotenv/config";
import { prisma } from "../src/lib/prisma.js";
import { seed } from "./seed.js";

async function main() {
  const count = await prisma.agent.count();
  if (count > 0) {
    console.log(`Database already has ${count} agent(s); skipping auto-seed.`);
    return;
  }
  console.log("Empty database detected; running initial Hathoj & Jaipur seed...");
  await seed();
}

main()
  .catch((err) => {
    console.error("Auto-seed check failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
