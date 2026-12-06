import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@ecommerce/database';
import { renderMarkdown } from '../site/markdown';
import { resolveMediaUrl } from '../media/resolve-media-url';
import { buildPagination } from '../admin/dto/pagination.dto';
import { HOME_NEWS_COUNT, plainExcerpt, splitHomeNews } from './news-home';

type NewsRow = NonNullable<Awaited<ReturnType<typeof prisma.news.findUnique>>>;

/** Обложка: относительный путь локального файла превращаем в полный адрес, внешние ссылки оставляем как есть */
export function newsImageUrl(url: string | null): string | null {
  return url ? resolveMediaUrl({ url }) : null;
}

/** Карточка новости для списков (без полного текста) */
export function toNewsCard(n: Pick<NewsRow, 'id' | 'slug' | 'title' | 'summary' | 'content' | 'imageUrl' | 'publishedAt'>) {
  return {
    id: n.id,
    slug: n.slug,
    title: n.title,
    summary: n.summary ?? plainExcerpt(n.content),
    imageUrl: newsImageUrl(n.imageUrl),
    publishedAt: n.publishedAt,
  };
}

/** Публично видны опубликованные новости, срок публикации которых уже наступил */
const publicWhere = () => ({ isPublished: true, publishedAt: { lte: new Date() } });
const NEWEST_FIRST = [{ publishedAt: 'desc' as const }, { createdAt: 'desc' as const }];

@Injectable()
export class NewsService {
  /** Главная: две свежие новости и следующие шесть (раскладка — splitHomeNews) */
  async home() {
    const rows = await prisma.news.findMany({
      where: publicWhere(),
      orderBy: NEWEST_FIRST,
      take: HOME_NEWS_COUNT,
    });
    const { latest, older } = splitHomeNews(rows.map(toNewsCard));
    return { latest, older };
  }

  async list(page = 1, limit = 12) {
    const where = publicWhere();
    const [rows, total] = await Promise.all([
      prisma.news.findMany({
        where,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.news.count({ where }),
    ]);
    return { items: rows.map(toNewsCard), pagination: buildPagination(page, limit, total) };
  }

  async getBySlug(slug: string) {
    const news = await prisma.news.findFirst({ where: { slug, ...publicWhere() } });
    if (!news) throw new NotFoundException('Новость не найдена');
    return {
      ...toNewsCard(news),
      html: renderMarkdown(news.content),
      updatedAt: news.updatedAt,
    };
  }
}
