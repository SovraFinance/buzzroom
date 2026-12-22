-- At most one homepage slideshow (category slideshows are keyed by categoryId instead)
CREATE UNIQUE INDEX "slideshows_homepage_singleton_key" ON "slideshows"("placement") WHERE "categoryId" IS NULL;
