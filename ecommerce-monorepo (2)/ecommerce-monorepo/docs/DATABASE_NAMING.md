# Имена объектов в PostgreSQL

Все таблицы, колонки, индексы, ограничения и enum-типы — в `snake_case`, поэтому в SQL **кавычки не нужны**:

```sql
SELECT id, email, role, is_verified FROM users WHERE email = 'master@example.com';
UPDATE users SET role = 'ADMIN' WHERE email = 'master@example.com';
SELECT o.id, o.total_cents, u.email FROM orders o JOIN users u ON u.id = o.user_id;
```

В коде (Prisma Client, TypeScript) ничего не изменилось: модели и поля по-прежнему `user.isVerified`, `order.totalCents`.
Соответствие задаётся в `packages/database/prisma/schema.prisma` через `@@map` (таблица, enum) и `@map` (колонка).

## Таблицы

| Модель Prisma | Таблица | Модель Prisma | Таблица |
|---|---|---|---|
| `User` | `users` | `Cart` | `cart` |
| `Order` | `orders` | `CartItem` | `cart_item` |
| `OrderItem` | `order_item` | `Favorite` | `favorite` |
| `UserAddress` | `user_address` | `CarouselSlide` | `carousel_slide` |
| `PasswordResetToken` | `password_reset_token` | `CarouselSettings` | `carousel_settings` |
| `EmailVerificationToken` | `email_verification_token` | `PromoCode` | `promo_code` |
| `Category` | `category` | `Review` | `review` |
| `Product` | `product` | `ProductMedia` | `product_media` |

Таблицы в единственном числе, кроме `users` и `orders`: `user` и `order` — зарезервированные слова SQL, и их пришлось бы
писать в кавычках (чего мы как раз избегаем).

Колонки: `createdAt` → `created_at`, `userId` → `user_id`, `priceCents` → `price_cents`, `isVerified` → `is_verified` и т.д.
Enum-типы: `role`, `order_status`, `payment_method`, `media_type`, `discount_type` (значения `PENDING`, `PAID`, `ADMIN`… прежние).
Индексы и ограничения: стандартные имена Prisma от новых имён — `users_email_key`, `orders_user_id_fkey`, `review_user_id_product_id_key`.

## Правила для новых моделей

1. `@@map("имя_таблицы")` в `snake_case`, в единственном числе.
2. `@map("snake_case")` для каждого поля с заглавной буквой (`@map("created_at")`); однословные поля (`name`, `email`) не трогаем.
3. После правок: `npx prisma format --schema packages/database/prisma/schema.prisma`, затем `npm run prisma:migrate`.
4. Не называйте таблицы и колонки зарезервированными словами (`user`, `order`, `group`, `table`, `select`…).

## Как применялась миграция

`prisma/migrations/20261128120000_snake_case_names/migration.sql` — только `RENAME` (таблиц, колонок, индексов, ограничений, типов):
данные не затрагиваются, дубликатов не создаётся. При обновлении боевой БД платформа применяет её сама при старте API.
Во время выкладки (несколько секунд) старая версия приложения ещё работает со старыми именами и может вернуть ошибки.
