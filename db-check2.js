const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const a = await prisma.article.findFirst({ select: { title: true, slug: true, coverMediaId: true, createdAt: true } });
  console.log("Neon first article:", JSON.stringify(a));
  const social = await prisma.socialPost.count();
  const users = await prisma.user.count();
  console.log("social:", social, "users:", users);
  await prisma.$disconnect();
})();
