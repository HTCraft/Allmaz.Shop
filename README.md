# Allmaz.Shop

Интернет-магазин: каталог, корзина, заказы (наличные или карта через ЮKassa), промокоды, отзывы и рейтинги,
личный кабинет, новости, аналитика продаж и управление контентом сайта из админки.

## Стек
- **Frontend:** Next.js 15, App Router (`apps/web`); админка — AdminLTE 4 + Bootstrap 5
- **Backend:** NestJS (`apps/api`)
- **БД:** PostgreSQL + Prisma (`packages/database`)
- **Менеджер пакетов:** npm workspaces, Node 22
- **Публикация:** RelaxDev.ru (два проекта из одного `Dockerfile`), CI — GitHub Actions

## Структура

```
├── apps/
│   ├── web/            # Next.js: витрина (группа (shop)) и /admin
│   └── api/            # NestJS: REST API, миграции применяются при старте
├── packages/
│   ├── database/       # Prisma schema, миграции, клиент (@ecommerce/database)
│   ├── shared/         # общий код
│   └── config/         # общие конфиги
├── docs/               # документация (см. ниже)
├── CLAUDE.md           # контекст проекта для Claude Code
├── package.json
├── tsconfig.base.json
└── .env.example
```

## Быстрый старт
1. `npm install` в корне.
2. Поднять PostgreSQL (`docker-compose.yml`) и создать `.env` по образцу `.env.example`.
3. `npm run prisma:generate`, затем `npm run prisma:migrate`.
4. `npm run db:seed` — только локально (admin@example.com / admin12345).
5. `npm run dev` — API на порту 4000 и сайт на 3000 вместе.

Прочие команды: `npm test` (автотесты API), `npm run build` (сборка и проверка типов).

## Документация
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — архитектура, база данных, API
- [`docs/DATABASE_NAMING.md`](docs/DATABASE_NAMING.md) — правила имён в PostgreSQL
- [`docs/TESTING.md`](docs/TESTING.md) — автотесты и тестовая БД
- [`docs/SITE_SETTINGS.md`](docs/SITE_SETTINGS.md) — контакты, реквизиты и страницы сайта
- [`docs/DEPLOY_RELAXDEV.md`](docs/DEPLOY_RELAXDEV.md) — публикация на RelaxDev и CI/CD
- [`docs/DEPLOY_RENDER.md`](docs/DEPLOY_RENDER.md) — устарело: прежняя инструкция для Render
