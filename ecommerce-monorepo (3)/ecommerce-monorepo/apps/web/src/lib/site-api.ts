import { getApiUrl } from './api-url';

const API_URL = getApiUrl();

/** Публичные настройки магазина: контакты, реквизиты, ссылки (редактируются в админке: «Настройки сайта») */
export interface SiteSettings {
  shopName: string;
  legalName: string | null;
  inn: string | null;
  ogrn: string | null;
  legalAddress: string | null;
  storeAddress: string | null;
  phone: string | null;
  phoneNote: string | null;
  phone2: string | null;
  phone2Note: string | null;
  email: string | null;
  workingHours: string | null;
  vkUrl: string | null;
  telegramUrl: string | null;
  whatsappUrl: string | null;
  youtubeUrl: string | null;
  requisites: string | null;
  updatedAt: string;
}

export interface SitePageSummary {
  slug: string;
  title: string;
}

export interface SitePageView extends SitePageSummary {
  html: string; // безопасный HTML, подготовленный API (текст экранирован)
  updatedAt: string;
}

// Данные кешируются на 30 секунд: подвал и контакты есть на каждой странице, а правки в админке
// видны почти сразу. Сбой API не должен ронять страницы — вместо данных возвращаем null / [].
const REVALIDATE = { next: { revalidate: 30 } } as const;

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, REVALIDATE);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const getSiteSettings = () => getJson<SiteSettings>('/site/settings');

export async function getSitePages(): Promise<SitePageSummary[]> {
  return (await getJson<SitePageSummary[]>('/site/pages')) ?? [];
}

export const getSitePage = (slug: string) =>
  getJson<SitePageView>(`/site/pages/${encodeURIComponent(slug)}`);

/** Номер для ссылки tel: — только цифры и ведущий «+» */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
