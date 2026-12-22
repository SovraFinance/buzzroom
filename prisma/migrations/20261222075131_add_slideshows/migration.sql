-- CreateEnum
CREATE TYPE "SlideshowPlacement" AS ENUM ('HOMEPAGE', 'CATEGORY');

-- CreateTable
CREATE TABLE "slideshows" (
    "id" TEXT NOT NULL,
    "placement" "SlideshowPlacement" NOT NULL DEFAULT 'HOMEPAGE',
    "categoryId" TEXT,
    "autoplayEnabled" BOOLEAN NOT NULL DEFAULT true,
    "autoplayInterval" INTEGER NOT NULL DEFAULT 5,
    "transitionType" TEXT NOT NULL DEFAULT 'slide',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "slideshows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slideshow_slides" (
    "id" TEXT NOT NULL,
    "slideshowId" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "customTitle" TEXT,
    "customSubtitle" TEXT,
    "eyebrow" TEXT,
    "displayImageMediaId" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "slideshow_slides_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "slideshows_isActive_placement_idx" ON "slideshows"("isActive", "placement");

-- CreateIndex
CREATE UNIQUE INDEX "slideshows_categoryId_placement_key" ON "slideshows"("categoryId", "placement");

-- CreateIndex
CREATE INDEX "slideshow_slides_slideshowId_displayOrder_idx" ON "slideshow_slides"("slideshowId", "displayOrder");

-- CreateIndex
CREATE INDEX "slideshow_slides_isActive_idx" ON "slideshow_slides"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "slideshow_slides_slideshowId_articleId_key" ON "slideshow_slides"("slideshowId", "articleId");

-- AddForeignKey
ALTER TABLE "slideshows" ADD CONSTRAINT "slideshows_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slideshow_slides" ADD CONSTRAINT "slideshow_slides_slideshowId_fkey" FOREIGN KEY ("slideshowId") REFERENCES "slideshows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slideshow_slides" ADD CONSTRAINT "slideshow_slides_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slideshow_slides" ADD CONSTRAINT "slideshow_slides_displayImageMediaId_fkey" FOREIGN KEY ("displayImageMediaId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
