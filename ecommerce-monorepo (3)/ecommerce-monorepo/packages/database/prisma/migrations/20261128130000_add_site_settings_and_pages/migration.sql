-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "shop_name" TEXT NOT NULL DEFAULT 'Allmaz.Shop',
    "legal_name" TEXT,
    "inn" TEXT,
    "ogrn" TEXT,
    "legal_address" TEXT,
    "store_address" TEXT,
    "phone" TEXT,
    "phone_note" TEXT,
    "phone2" TEXT,
    "phone2_note" TEXT,
    "email" TEXT,
    "working_hours" TEXT,
    "vk_url" TEXT,
    "telegram_url" TEXT,
    "whatsapp_url" TEXT,
    "youtube_url" TEXT,
    "requisites" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_page" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_page_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_page_slug_key" ON "site_page"("slug");
