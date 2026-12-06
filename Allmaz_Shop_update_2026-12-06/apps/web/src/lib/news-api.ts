import { getApiUrl } from './api-url';

const API_URL = getApiUrl();

/** Карточка новости для списков */
export interface NewsCardData {
  id: string;
  slug: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string;
}

export interface NewsView extends NewsCardData {
  html: string; // безопасный HTML, подготовленный API (текст экранирован)
  updatedAt: string;
}

export interface HomeNews {
  latest: NewsCardData[]; // две самые свежие
  older: NewsCardData[]; // следующие шесть
}

export interface NewsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NewsPageData {
  items: NewsCardData[];
  pagination: NewsPagination;
}

// Кеш на 30 секунд, как у данных сайта: правки из админки видны почти сразу.
// Сбой API не должен ронять страницы — вместо данных возвращаем null.
async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 30 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const getHomeNews = () => getJson<HomeNews>('/news/home');

export const getNewsPage = (page = 1, limit = 12) =>
  getJson<NewsPageData>(`/news?page=${page}&limit=${limit}`);

export const getNewsItem = (slug: string) =>
  getJson<NewsView>(`/news/${encodeURIComponent(slug)}`);

/** «6 декабря 2026»; часовой пояс задан явно, чтобы дата не зависела от настроек сервера */
export function formatNewsDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Moscow',
  });
}
