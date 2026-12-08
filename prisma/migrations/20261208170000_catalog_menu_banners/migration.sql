ALTER TABLE "categories" ADD COLUMN "menu_visible" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "categories" ADD COLUMN "menu_image" TEXT NOT NULL DEFAULT '';
ALTER TABLE "categories" ADD COLUMN "menu_sort" INTEGER NOT NULL DEFAULT 0;

UPDATE "categories"
SET "menu_visible" = true,
    "menu_sort" = "sort"
WHERE "parent_id" IS NULL
  AND "slug" NOT LIKE 'demo-%';

CREATE TABLE "banners" (
    "id" SERIAL NOT NULL,
    "slot" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "href" TEXT NOT NULL DEFAULT '',
    "image_path" TEXT NOT NULL DEFAULT '',
    "sort" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "banners_pkey" PRIMARY KEY ("id")
);
