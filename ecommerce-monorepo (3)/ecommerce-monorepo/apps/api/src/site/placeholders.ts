/**
 * Подстановки в текстах страниц: {{phone}}, {{legal_name}}... заменяются данными из настроек сайта,
 * поэтому реквизиты в оферте и политике не нужно набирать вручную — они всегда совпадают с настройками.
 */
export interface PlaceholderInfo {
  key: string;
  label: string;
}

export const PLACEHOLDERS: PlaceholderInfo[] = [
  { key: 'shop_name', label: 'Название магазина' },
  { key: 'legal_name', label: 'Юридическое лицо / ИП' },
  { key: 'inn', label: 'ИНН' },
  { key: 'ogrn', label: 'ОГРН / ОГРНИП' },
  { key: 'legal_address', label: 'Юридический адрес' },
  { key: 'store_address', label: 'Адрес магазина / пункта выдачи' },
  { key: 'phone', label: 'Телефон' },
  { key: 'email', label: 'Email' },
  { key: 'working_hours', label: 'Часы работы' },
  { key: 'requisites', label: 'Банковские реквизиты' },
  { key: 'site_url', label: 'Адрес сайта' },
];

const PATTERN = /\{\{\s*([a-z0-9_]+)\s*\}\}/g;

export type PlaceholderValues = Record<string, string | null | undefined>;

/** Подставляет значения; незаполненные поля заменяются на «—» */
export function fillPlaceholders(text: string, values: PlaceholderValues): string {
  return text.replace(PATTERN, (_m, key: string) => values[key]?.trim() || '—');
}

/** Ключи подстановок, использованных в тексте (без повторов) */
export function findPlaceholders(text: string): string[] {
  return [...new Set([...text.matchAll(PATTERN)].map((m) => m[1] as string))];
}

/** Подстановки, использованные в тексте, но не заполненные в настройках */
export function missingPlaceholders(text: string, values: PlaceholderValues): string[] {
  return findPlaceholders(text).filter((k) => !values[k]?.trim());
}

/** Отметка в шаблонах «заполнить вручную» — такие страницы нельзя публиковать, пока отметка есть */
export const TODO_MARK = '[УКАЖИТЕ';
export const hasTodoMarks = (text: string) => text.includes(TODO_MARK);
