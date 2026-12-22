/**
 * Non-destructive slideshow seed — safe to run against any environment (including
 * production). It only creates/refreshes the slideshow + slideshow_slides tables and
 * references EXISTING published articles; it never touches articles or other content.
 *
 * Usage: npx tsx scripts/seed-slideshows.ts
 */
import { PrismaClient } from "@prisma/client";
import { seedSlideshows } from "../prisma/seed-slideshows-shared";

const prisma = new PrismaClient();

(async () => {
  const { created, skipped } = await seedSlideshows(prisma);
  console.log(`✔ Slideshows seeded: ${created} created/updated${skipped.length ? `, skipped: ${skipped.join("; ")}` : ""}`);
  await prisma.$disconnect();
})();
