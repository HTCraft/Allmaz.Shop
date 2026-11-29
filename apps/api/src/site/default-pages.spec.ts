import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import { DEFAULT_PAGES } from './default-pages';
import { renderMarkdown } from './markdown';
import { PLACEHOLDERS, findPlaceholders, fillPlaceholders } from './placeholders';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('шаблоны страниц по умолчанию', () => {
  it('адреса уникальны и допустимы, порядок задан', () => {
    const slugs = DEFAULT_PAGES.map((p) => p.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    for (const p of DEFAULT_PAGES) assert.match(p.slug, SLUG);
    assert.deepEqual(slugs, ['offer', 'privacy', 'delivery', 'returns']);
    const orders = DEFAULT_PAGES.map((p) => p.sortOrder);
    assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  });

  it('используют только известные подстановки', () => {
    const known = new Set(PLACEHOLDERS.map((p) => p.key));
    for (const p of DEFAULT_PAGES) {
      for (const key of findPlaceholders(p.content)) {
        assert.ok(known.has(key), `${p.slug}: неизвестная подстановка {{${key}}}`);
      }
    }
  });

  it('после подстановки не остаётся «{{…}}» и текст безопасно рендерится', () => {
    for (const p of DEFAULT_PAGES) {
      const html = renderMarkdown(fillPlaceholders(p.content, { phone: '+7 000', shop_name: 'Магазин' }));
      assert.ok(!html.includes('{{'), p.slug);
      assert.ok(html.includes('<h2>'), p.slug);
      assert.ok(!/<script/i.test(html), p.slug);
    }
  });

  it('там, где нужны решения владельца, стоят пометки «[УКАЖИТЕ …]» (такие страницы не публикуются автоматически)', () => {
    for (const slug of ['privacy', 'delivery', 'returns']) {
      const page = DEFAULT_PAGES.find((p) => p.slug === slug)!;
      assert.ok(page.content.includes('[УКАЖИТЕ'), slug);
    }
  });
});
