import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import { REGISTRATIONS_DAYS, buildRegistrationsWeek, registrationsWindowStart } from './registrations-report';

const MSK = 'Europe/Moscow'; // UTC+3 круглый год
const NOW = new Date('2026-12-06T10:00:00Z'); // 13:00 по Москве, 6 декабря

describe('registrationsWindowStart', () => {
  it('окно — семь дней, включая сегодня', () => {
    assert.equal(registrationsWindowStart(MSK, NOW), '2026-11-30');
  });

  it('сегодня определяется по времени магазина, а не по UTC', () => {
    // 22:30 UTC 6 декабря — в Москве уже 7 декабря
    assert.equal(registrationsWindowStart(MSK, new Date('2026-12-06T22:30:00Z')), '2026-12-01');
  });
});

describe('buildRegistrationsWeek', () => {
  it('возвращает все семь дней по порядку, в том числе без регистраций', () => {
    const { days, total } = buildRegistrationsWeek([], MSK, NOW);
    assert.equal(days.length, REGISTRATIONS_DAYS);
    assert.equal(days[0]!.date, '2026-11-30');
    assert.equal(days[6]!.date, '2026-12-06');
    assert.ok(days.every((d) => d.count === 0));
    assert.equal(total, 0);
  });

  it('считает регистрации по дням и в сумме', () => {
    const { days, total } = buildRegistrationsWeek(
      [
        new Date('2026-12-06T08:00:00Z'),
        new Date('2026-12-06T09:30:00Z'),
        new Date('2026-12-04T12:00:00Z'),
        new Date('2026-11-30T05:00:00Z'),
      ],
      MSK,
      NOW,
    );
    const byDate = Object.fromEntries(days.map((d) => [d.date, d.count]));
    assert.equal(byDate['2026-12-06'], 2);
    assert.equal(byDate['2026-12-04'], 1);
    assert.equal(byDate['2026-11-30'], 1);
    assert.equal(total, 4);
  });

  it('граница суток — по времени магазина', () => {
    // 21:30 UTC 5 декабря = 00:30 6 декабря в Москве
    const { days } = buildRegistrationsWeek([new Date('2026-12-05T21:30:00Z')], MSK, NOW);
    const byDate = Object.fromEntries(days.map((d) => [d.date, d.count]));
    assert.equal(byDate['2026-12-06'], 1);
    assert.equal(byDate['2026-12-05'], 0);
  });

  it('регистрации старше недели и из будущего не учитываются', () => {
    const { total } = buildRegistrationsWeek(
      [new Date('2026-11-29T20:00:00Z'), new Date('2026-11-01T00:00:00Z'), new Date('2026-12-08T00:00:00Z')],
      MSK,
      NOW,
    );
    assert.equal(total, 0);
  });
});
