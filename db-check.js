const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const assets = await prisma.mediaAsset.count();
  const blobs = await prisma.$queryRawUnsafe(`SELECT count(*)::int AS n FROM media_blobs`);
  const noCover = await prisma.article.count({ where: { deletedAt: null, coverMediaId: null } });
  const withCover = await prisma.article.count({ where: { deletedAt: null, coverMediaId: { not: null } } });
  console.log(JSON.stringify({ assets, blobs: blobs[0].n, articlesNoCover: noCover, articlesWithCover: withCover }));
  await prisma.$disconnect();
})();
