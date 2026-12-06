import { dbTestsEnabled } from '../../test/setup-env'; // должен быть первым импортом
import { strict as assert } from 'assert';
import { after, beforeEach, describe, it } from 'node:test';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { prisma } from '@ecommerce/database';
import { resetDb } from '../../test/db';
import { AdminNewsService } from '../admin/news/admin-news.service';
import { NewsService } from './news.service';

const suite = dbTestsEnabled ? describe : describe.skip;

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

suite('Новости (нужна тестовая БД)', () => {
  const news = new NewsService();
  const admin = new AdminNewsService();

  beforeEach(resetDb);
  after(async () => {
    await prisma.$disconnect();
  });

  const make = (title: string, extra: Partial<{ isPublished: boolean; publishedAt: Date; summary: string }> = {}) =>
    prisma.news.create({
      data: { slug: title.toLowerCase().replace(/\s+/g, '-'), title, content: `Текст: ${title}`, ...extra },
    });

  it('главная: две свежие отдельно, следующие шесть — плиткой, остальные не попадают', async () => {
    for (let i = 1; i <= 10; i++) await make(`Новость ${i}`, { publishedAt: daysAgo(i) });

    const { latest, older } = await news.home();

    assert.deepEqual(latest.map((n) => n.title), ['Новость 1', 'Новость 2']);
    assert.deepEqual(older.map((n) => n.title), [3, 4, 5, 6, 7, 8].map((i) => `Новость ${i}`));
  });

  it('черновики и новости с будущей датой публично не видны', async () => {
    await make('Опубликована', { publishedAt: daysAgo(1) });
    await make('Черновик', { isPublished: false, publishedAt: daysAgo(1) });
    await make('Отложена', { publishedAt: new Date(Date.now() + 2 * DAY) });

    const { latest } = await news.home();
    assert.deepEqual(latest.map((n) => n.title), ['Опубликована']);
    assert.equal((await news.list()).pagination.total, 1);
    await assert.rejects(news.getBySlug('chernovik'), NotFoundException);
    await assert.rejects(news.getBySlug('otlozhena'), NotFoundException);
  });

  it('анонс берётся из текста, если не заполнен; страница новости отдаёт безопасный HTML', async () => {
    await prisma.news.create({
      data: { slug: 'x', title: 'X', content: '# Заголовок\n\nТекст с <script>alert(1)</script>' },
    });
    const { latest } = await news.home();
    assert.ok(latest[0]!.summary.startsWith('Заголовок Текст'));

    const page = await news.getBySlug('x');
    assert.ok(!page.html.includes('<script>'));
  });

  it('список разбит на страницы', async () => {
    for (let i = 1; i <= 5; i++) await make(`Н ${i}`, { publishedAt: daysAgo(i) });
    const second = await news.list(2, 2);
    assert.deepEqual(second.items.map((n) => n.title), ['Н 3', 'Н 4']);
    assert.equal(second.pagination.totalPages, 3);
  });

  it('админка: адрес строится из заголовка и не повторяется', async () => {
    const a = await admin.create({ title: 'Новая коллекция', content: 'a' });
    const b = await admin.create({ title: 'Новая коллекция', content: 'b' });
    assert.equal(a.slug, 'novaya-kollektsiya');
    assert.equal(b.slug, 'novaya-kollektsiya-2');
    assert.equal(a.status, 'published');
  });

  it('админка: занятый вручную адрес — конфликт; статусы черновик и отложена', async () => {
    await admin.create({ title: 'Первая', slug: 'first', content: 'a' });
    await assert.rejects(admin.create({ title: 'Другая', slug: 'first', content: 'b' }), ConflictException);

    const draft = await admin.create({ title: 'Черновик', content: 'a', isPublished: false });
    const planned = await admin.create({
      title: 'Позже',
      content: 'a',
      publishedAt: new Date(Date.now() + DAY).toISOString(),
    });
    assert.equal(draft.status, 'draft');
    assert.equal(planned.status, 'scheduled');
  });

  it('админка: правка и удаление', async () => {
    const created = await admin.create({ title: 'Было', content: 'a', summary: 'Анонс' });
    const updated = await admin.update(created.id, { title: 'Стало', summary: null });
    assert.equal(updated.title, 'Стало');
    assert.equal(updated.summary, null);
    assert.equal(updated.slug, created.slug); // адрес при правке заголовка не меняется

    await admin.remove(created.id);
    assert.equal(await prisma.news.count(), 0);
    await assert.rejects(admin.update(created.id, { title: 'Ещё' }), NotFoundException);
  });
});
