/**
 * Раскладка новостей на главной: две самые свежие — крупно в две колонки, следующие — плиткой в три колонки.
 * Чистые функции без обращения к БД (тесты — news-home.spec.ts).
 */
export const HOME_LATEST_COUNT = 2;
export const HOME_OLDER_COUNT = 6; // два ряда по три
export const HOME_NEWS_COUNT = HOME_LATEST_COUNT + HOME_OLDER_COUNT;

/** Новости должны прийти уже отсортированными от новых к старым */
export function splitHomeNews<T>(sortedNewestFirst: T[]): { latest: T[]; older: T[] } {
  return {
    latest: sortedNewestFirst.slice(0, HOME_LATEST_COUNT),
    older: sortedNewestFirst.slice(HOME_LATEST_COUNT, HOME_NEWS_COUNT),
  };
}

/**
 * Краткий текст для карточки, если анонс не заполнен: убирает разметку Markdown (заголовки, списки,
 * выделение, ссылки) и обрезает по границе слова.
 */
export function plainExcerpt(markdown: string, max = 160): string {
  const text = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*([-*]|\d+\.)\s+/gm, '')
    .replace(/^\s*-{3,}\s*$/gm, ' ')
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:!?-]+$/, '')}…`;
}

/** Адрес новости: из заголовка (уже транслитерированного slugify) или «news», плюс суффикс при повторе */
export function newsSlugCandidate(base: string, attempt: number): string {
  const root = (base || 'news').slice(0, 60).replace(/-+$/, '') || 'news';
  return attempt <= 1 ? root : `${root}-${attempt}`;
}

export type NewsStatus = 'published' | 'scheduled' | 'draft';

/** Статус для админки: черновик, отложена (дата публикации ещё не наступила) или опубликована */
export function newsStatus(isPublished: boolean, publishedAt: Date, now: Date = new Date()): NewsStatus {
  if (!isPublished) return 'draft';
  return publishedAt.getTime() > now.getTime() ? 'scheduled' : 'published';
}
