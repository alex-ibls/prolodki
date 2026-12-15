UPDATE "banners"
SET "title" = E'Мотор, который\nПОТЯНЕТ!',
    "lead" = 'Надёжные лодочные моторы для любых задач',
    "sort" = 0,
    "active" = true
WHERE "slot" = 'slider' AND "href" = '/catalog/motors';

UPDATE "banners"
SET "sort" = 1
WHERE "slot" = 'slider' AND "href" = '/catalog/motor-boats';

UPDATE "banners"
SET "title" = 'Сервисный центр',
    "lead" = 'Профессиональный ремонт и обслуживание',
    "href" = '/service',
    "image_path" = 'banners/05d2e8b9-304a-41c8-9460-46eec7a8ec99.webp',
    "sort" = 0,
    "active" = true
WHERE "slot" IN ('top', 'square');

UPDATE "banners"
SET "title" = 'Тюнинг студия',
    "lead" = 'Индивидуальные решения для вашей лодки',
    "href" = '/tuning',
    "image_path" = 'banners/916be5f0-0895-4bc4-b68c-3cfb4d851d2b.webp',
    "sort" = 0,
    "active" = true
WHERE "slot" = 'bottom';
