ALTER TABLE "nomenclature_images" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'photo';
ALTER TABLE "nomenclature_images" ADD COLUMN "poster_path" TEXT NOT NULL DEFAULT '';
ALTER TABLE "listing_images" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'photo';
ALTER TABLE "listing_images" ADD COLUMN "poster_path" TEXT NOT NULL DEFAULT '';
