import type { MetadataRoute } from 'next';
import { getCategories, getProducts } from '../lib/catalog-api';
import { getSiteUrl } from '../lib/seo';
import { getSitePages } from '../lib/site-api';
import { getNewsPage } from '../lib/news-api';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 200;
const MAX_PAGES = 250; // с запасом под лимит sitemap в 50 000 адресов

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getSiteUrl();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/catalog`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/news`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/contacts`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  // Новости (до 1000 последних); сбой API даёт пустой список
  for (let page = 1; page <= 20; page++) {
    const data = await getNewsPage(page, 50);
    if (!data) break;
    for (const n of data.items) {
      entries.push({
        url: `${base}/news/${encodeURIComponent(n.slug)}`,
        lastModified: new Date(n.publishedAt),
        changeFrequency: 'monthly',
        priority: 0.5,
      });
    }
    if (page >= data.pagination.totalPages) break;
  }

  for (const p of await getSitePages()) {
    entries.push({ url: `${base}/legal/${encodeURIComponent(p.slug)}`, changeFrequency: 'yearly', priority: 0.2 });
  }

  // Если API недоступен, отдаём хотя бы статические страницы — карта сайта не должна падать с 500
  try {
    const categories = await getCategories();
    for (const c of categories) {
      entries.push({
        url: `${base}/catalog?category=${encodeURIComponent(c.slug)}`,
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }

    for (let page = 1; page <= MAX_PAGES; page++) {
      const { items, pagination } = await getProducts({ page, limit: PAGE_SIZE });
      for (const p of items) {
        entries.push({
          url: `${base}/catalog/${encodeURIComponent(p.slug)}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
      if (page >= pagination.totalPages) break;
    }
  } catch {
    // см. комментарий выше
  }

  return entries;
}
