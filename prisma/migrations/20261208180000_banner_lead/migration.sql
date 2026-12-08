ALTER TABLE "banners" ADD COLUMN "lead" TEXT NOT NULL DEFAULT '';

UPDATE "banners"
SET "title" = 'Лодка под ваш мотор',
    "lead" = 'Новые и с пробегом — есть в наличии'
WHERE "slot" = 'slider' AND "href" = '/catalog/motor-boats';

UPDATE "banners"
SET "title" = 'Мотор, который потянет',
    "lead" = 'Подвесные от 9,9 до 30 л.с.'
WHERE "slot" = 'slider' AND "href" = '/catalog/motors';

UPDATE "banners"
SET "title" = 'Прицеп к вашей лодке',
    "lead" = 'Увезёте в день покупки'
WHERE "slot" = 'top' AND "href" = '/catalog/trailers';

UPDATE "banners"
SET "title" = 'Соберитесь на воду',
    "lead" = 'Жилеты, якоря и вёсла'
WHERE "slot" = 'bottom' AND "href" = '/catalog/accessories';
