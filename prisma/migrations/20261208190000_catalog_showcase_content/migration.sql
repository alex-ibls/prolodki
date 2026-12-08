UPDATE "banners"
SET "title" = 'Лодка под ваш мотор',
    "lead" = 'Новые и с пробегом — есть в наличии',
    "image_path" = 'banners/d5bf488d-81db-4263-a8e5-b2244bfcf14f.webp',
    "sort" = 0,
    "active" = true
WHERE "slot" = 'slider' AND "href" = '/catalog/motor-boats';

INSERT INTO "banners" ("slot", "title", "lead", "href", "image_path", "sort", "active")
SELECT 'slider', 'Лодка под ваш мотор', 'Новые и с пробегом — есть в наличии', '/catalog/motor-boats', 'banners/d5bf488d-81db-4263-a8e5-b2244bfcf14f.webp', 0, true
WHERE NOT EXISTS (
  SELECT 1 FROM "banners" WHERE "slot" = 'slider' AND "href" = '/catalog/motor-boats'
);

UPDATE "banners"
SET "title" = 'Мотор, который потянет',
    "lead" = 'Подвесные от 9,9 до 30 л.с.',
    "image_path" = 'banners/00fa80e7-f943-4ce9-9a15-88d2645c3246.webp',
    "sort" = 1,
    "active" = true
WHERE "slot" = 'slider' AND "href" = '/catalog/motors';

INSERT INTO "banners" ("slot", "title", "lead", "href", "image_path", "sort", "active")
SELECT 'slider', 'Мотор, который потянет', 'Подвесные от 9,9 до 30 л.с.', '/catalog/motors', 'banners/00fa80e7-f943-4ce9-9a15-88d2645c3246.webp', 1, true
WHERE NOT EXISTS (
  SELECT 1 FROM "banners" WHERE "slot" = 'slider' AND "href" = '/catalog/motors'
);

UPDATE "banners"
SET "title" = 'Прицеп к вашей лодке',
    "lead" = 'Увезёте в день покупки',
    "image_path" = 'banners/52c152fd-9491-48ad-84ab-f7d363c54435.webp',
    "sort" = 0,
    "active" = true
WHERE "slot" IN ('top', 'square') AND "href" = '/catalog/trailers';

INSERT INTO "banners" ("slot", "title", "lead", "href", "image_path", "sort", "active")
SELECT 'top', 'Прицеп к вашей лодке', 'Увезёте в день покупки', '/catalog/trailers', 'banners/52c152fd-9491-48ad-84ab-f7d363c54435.webp', 0, true
WHERE NOT EXISTS (
  SELECT 1 FROM "banners" WHERE "slot" IN ('top', 'square') AND "href" = '/catalog/trailers'
);

UPDATE "banners"
SET "title" = 'Соберитесь на воду',
    "lead" = 'Жилеты, якоря и вёсла',
    "image_path" = 'banners/183e3e2b-8362-4621-86eb-d99ae5cf72fd.webp',
    "sort" = 0,
    "active" = true
WHERE "slot" = 'bottom' AND "href" = '/catalog/accessories';

INSERT INTO "banners" ("slot", "title", "lead", "href", "image_path", "sort", "active")
SELECT 'bottom', 'Соберитесь на воду', 'Жилеты, якоря и вёсла', '/catalog/accessories', 'banners/183e3e2b-8362-4621-86eb-d99ae5cf72fd.webp', 0, true
WHERE NOT EXISTS (
  SELECT 1 FROM "banners" WHERE "slot" = 'bottom' AND "href" = '/catalog/accessories'
);

UPDATE "categories" SET "menu_image" = 'catalog-menu/eb562323-f5d4-46d9-8c19-186b3b752e47.webp' WHERE "slug" = 'motor-boats';
UPDATE "categories" SET "menu_image" = 'catalog-menu/082f2861-5715-45f8-9aab-9e9549da4da1.webp' WHERE "slug" = 'rowing';
UPDATE "categories" SET "menu_image" = 'catalog-menu/fad5964a-a37b-46ee-bb9b-00669aafad0f.webp' WHERE "slug" = 'motors';
UPDATE "categories" SET "menu_image" = 'catalog-menu/3b7d2c6f-7de3-4d90-a714-8607582cbe91.webp' WHERE "slug" = 'trailers';
UPDATE "categories" SET "menu_image" = 'catalog-menu/dc7ea665-c849-4deb-8cb1-b3e98a851d36.webp' WHERE "slug" = 'accessories';
UPDATE "categories" SET "menu_image" = 'catalog-menu/0bb0e7dc-da27-491c-a9e4-3792eba2281f.webp' WHERE "slug" = 'equipment';
