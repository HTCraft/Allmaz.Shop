import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import { newsSlugCandidate, newsStatus, plainExcerpt, splitHomeNews } from './news-home';

describe('splitHomeNews', () => {
  const make = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

  it('две свежие — отдельно, следующие шесть — плиткой', () => {
    const { latest, older } = splitHomeNews(make(10));
    assert.deepEqual(latest, [1, 2]);
    assert.deepEqual(older, [3, 4, 5, 6, 7, 8]);
  });

  it('меньше двух новостей — плитки нет', () => {
    assert.deepEqual(splitHomeNews(make(1)), { latest: [1], older: [] });
    assert.deepEqual(splitHomeNews([]), { latest: [], older: [] });
  });

  it('ровно две или неполный ряд', () => {
    assert.deepEqual(splitHomeNews(make(2)), { latest: [1, 2], older: [] });
    assert.deepEqual(splitHomeNews(make(5)).older, [3, 4, 5]);
  });
});

describe('plainExcerpt', () => {
  it('убирает разметку Markdown', () => {
    const md = '# Заголовок\n\nНовая **коллекция** колец и [каталог](/catalog).\n\n- пункт один\n- пункт два';
    assert.equal(plainExcerpt(md, 200), 'Заголовок Новая коллекция колец и каталог. пункт один пункт два');
  });

  it('короткий текст не трогает, длинный режет по слову и добавляет «…»', () => {
    assert.equal(plainExcerpt('Коротко', 50), 'Коротко');
    const out = plainExcerpt('слово '.repeat(40), 30);
    assert.ok(out.endsWith('…'));
    assert.ok(out.length <= 31);
    assert.ok(!out.includes('  '));
  });

  it('пустой ввод — пустая строка', () => {
    assert.equal(plainExcerpt('  \n '), '');
  });
});

describe('newsSlugCandidate', () => {
  it('первый вариант без суффикса, затем -2, -3', () => {
    assert.equal(newsSlugCandidate('novaya-kollektsiya', 1), 'novaya-kollektsiya');
    assert.equal(newsSlugCandidate('novaya-kollektsiya', 2), 'novaya-kollektsiya-2');
    assert.equal(newsSlugCandidate('novaya-kollektsiya', 3), 'novaya-kollektsiya-3');
  });

  it('пустая основа — «news», длинная обрезается', () => {
    assert.equal(newsSlugCandidate('', 1), 'news');
    assert.equal(newsSlugCandidate('a'.repeat(100), 1).length, 60);
  });
});

describe('newsStatus', () => {
  const now = new Date('2026-12-06T12:00:00Z');

  it('черновик, отложена, опубликована', () => {
    assert.equal(newsStatus(false, new Date('2026-12-01T00:00:00Z'), now), 'draft');
    assert.equal(newsStatus(true, new Date('2026-12-07T00:00:00Z'), now), 'scheduled');
    assert.equal(newsStatus(true, new Date('2026-12-06T12:00:00Z'), now), 'published');
    assert.equal(newsStatus(true, new Date('2026-12-01T00:00:00Z'), now), 'published');
  });

  it('черновик остаётся черновиком даже с будущей датой', () => {
    assert.equal(newsStatus(false, new Date('2027-01-01T00:00:00Z'), now), 'draft');
  });
});
