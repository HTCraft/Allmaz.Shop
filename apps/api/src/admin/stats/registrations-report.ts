import { addDays, localDateKey } from './sales-report';

/**
 * Регистрации пользователей по дням за последнюю неделю (для графика на дашборде админки).
 * Чистая функция без обращения к БД: сервис достаёт даты регистрации, а группирует по дням этот файл.
 * Границы суток — в часовом поясе магазина (SHOP_TIMEZONE), как и в отчёте по продажам.
 */
export const REGISTRATIONS_DAYS = 7;

export interface RegistrationDay {
  date: string; // YYYY-MM-DD
  count: number;
}

/** Первый день окна (включительно) — для выборки из БД берётся его начало по времени магазина */
export function registrationsWindowStart(tz: string, now: Date = new Date()): string {
  return addDays(localDateKey(now, tz), -(REGISTRATIONS_DAYS - 1));
}

/** Все семь дней окна, включая «сегодня» и дни без регистраций; даты вне окна игнорируются */
export function buildRegistrationsWeek(
  createdAts: Date[],
  tz: string,
  now: Date = new Date(),
): { days: RegistrationDay[]; total: number } {
  const first = registrationsWindowStart(tz, now);
  const counts = new Map<string, number>();
  for (let i = 0; i < REGISTRATIONS_DAYS; i++) counts.set(addDays(first, i), 0);

  for (const createdAt of createdAts) {
    const key = localDateKey(createdAt, tz);
    const current = counts.get(key);
    if (current !== undefined) counts.set(key, current + 1);
  }

  const days = [...counts.entries()].map(([date, count]) => ({ date, count }));
  return { days, total: days.reduce((sum, d) => sum + d.count, 0) };
}
