interface Day {
  date: string; // YYYY-MM-DD
  count: number;
}

const WIDTH = 560;
const HEIGHT = 220;
const PAD = { top: 22, right: 8, bottom: 40, left: 8 };

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** «пн» для даты YYYY-MM-DD (день недели не зависит от часового пояса: берём календарную дату как UTC) */
const weekday = (key: string) => WEEKDAYS[new Date(`${key}T00:00:00Z`).getUTCDay()]!;
const shortDate = (key: string) => `${key.slice(8, 10)}.${key.slice(5, 7)}`;

/** Столбчатая диаграмма регистраций по дням на чистом SVG: над столбцом — число, под ним — день недели и дата */
export default function RegistrationsChart({ days }: { days: Day[] }) {
  const max = Math.max(...days.map((d) => d.count), 0);
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(days.length, 1);
  const barW = Math.min(slot * 0.6, 48);
  const baseY = PAD.top + innerH;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Регистрации пользователей по дням за последнюю неделю"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      <line x1={PAD.left} x2={WIDTH - PAD.right} y1={baseY} y2={baseY} stroke="currentColor" strokeOpacity={0.25} />
      {days.map((d, i) => {
        const h = max > 0 ? (d.count / max) * innerH : 0;
        const cx = PAD.left + slot * i + slot / 2;
        const isToday = i === days.length - 1;
        return (
          <g key={d.date}>
            <title>{`${shortDate(d.date)}: ${d.count}`}</title>
            {d.count > 0 && (
              <rect
                x={cx - barW / 2}
                y={baseY - h}
                width={barW}
                height={h}
                rx={3}
                fill="#0d6efd"
                fillOpacity={isToday ? 1 : 0.7}
              />
            )}
            <text
              x={cx}
              y={baseY - h - 6}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="currentColor"
              fillOpacity={d.count > 0 ? 1 : 0.4}
            >
              {d.count}
            </text>
            <text x={cx} y={baseY + 16} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.75}>
              {weekday(d.date)}
            </text>
            <text x={cx} y={baseY + 31} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.5}>
              {shortDate(d.date)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
