-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('YOUTUBE', 'TIKTOK', 'INSTAGRAM');

-- CreateEnum
CREATE TYPE "SocialContentType" AS ENUM ('VIDEO', 'REEL', 'CAROUSEL', 'IMAGE');

-- CreateTable
CREATE TABLE "social_posts" (
    "id" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "title" TEXT NOT NULL,
    "creatorName" TEXT NOT NULL,
    "creatorHandle" TEXT NOT NULL,
    "profileUrl" TEXT NOT NULL,
    "contentUrl" TEXT NOT NULL,
    "embedUrl" TEXT,
    "thumbnailUrl" TEXT,
    "caption" TEXT,
    "contentType" "SocialContentType" NOT NULL DEFAULT 'VIDEO',
    "durationLabel" TEXT,
    "categoryId" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "status" "ArticleStatus" NOT NULL DEFAULT 'PUBLISHED',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "social_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "social_posts_contentUrl_key" ON "social_posts"("contentUrl");

-- CreateIndex
CREATE INDEX "social_posts_platform_status_displayOrder_idx" ON "social_posts"("platform", "status", "displayOrder");

-- CreateIndex
CREATE INDEX "social_posts_deletedAt_idx" ON "social_posts"("deletedAt");

-- AddForeignKey
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
