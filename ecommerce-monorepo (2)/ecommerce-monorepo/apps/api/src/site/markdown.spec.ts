import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('заголовки сдвигаются на уровень вниз (h1 страницы выводится отдельно)', () => {
    assert.equal(renderMarkdown('# Раздел'), '<h2>Раздел</h2>');
    assert.equal(renderMarkdown('## Подраздел'), '<h3>Подраздел</h3>');
    assert.equal(renderMarkdown('### Пункт'), '<h4>Пункт</h4>');
  });

  it('абзацы разделяются пустой строкой, переносы внутри абзаца — <br>', () => {
    assert.equal(renderMarkdown('Строка 1\nСтрока 2\n\nНовый абзац'), '<p>Строка 1<br>Строка 2</p>\n<p>Новый абзац</p>');
  });

  it('маркированные и нумерованные списки', () => {
    assert.equal(renderMarkdown('- один\n- два'), '<ul><li>один</li><li>два</li></ul>');
    assert.equal(renderMarkdown('1. первый\n2) второй'), '<ol><li>первый</li><li>второй</li></ol>');
    assert.equal(
      renderMarkdown('- a\n1. b'),
      '<ul><li>a</li></ul>\n<ol><li>b</li></ol>',
    );
  });

  it('жирный и курсив', () => {
    assert.equal(renderMarkdown('Это **важно** и *очень*'), '<p>Это <strong>важно</strong> и <em>очень</em></p>');
  });

  it('подчёркивания внутри слов не превращаются в курсив', () => {
    assert.equal(renderMarkdown('значение snake_case_name остаётся'), '<p>значение snake_case_name остаётся</p>');
  });

  it('горизонтальная линия', () => {
    assert.equal(renderMarkdown('до\n\n---\n\nпосле'), '<p>до</p>\n<hr>\n<p>после</p>');
  });

  describe('безопасность', () => {
    it('HTML во входном тексте экранируется', () => {
      const html = renderMarkdown('<script>alert(1)</script> <img src=x onerror=alert(1)> & "кавычки"');
      assert.ok(!html.includes('<script'));
      assert.ok(!html.includes('<img'));
      assert.ok(html.includes('&lt;script&gt;'));
      assert.ok(html.includes('&amp;'));
      assert.ok(html.includes('&quot;кавычки&quot;'));
    });

    it('заголовки и элементы списков тоже экранируются', () => {
      assert.ok(!renderMarkdown('# <b>x</b>').includes('<b>'));
      assert.ok(!renderMarkdown('- <i>x</i>').includes('<i>'));
    });

    it('ссылки http(s), mailto, tel и относительные разрешены', () => {
      assert.equal(
        renderMarkdown('[сайт](https://example.com/a?b=1&c=2)'),
        '<p><a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">сайт</a></p>',
      );
      assert.equal(renderMarkdown('[почта](mailto:a@b.ru)'), '<p><a href="mailto:a@b.ru">почта</a></p>');
      assert.equal(renderMarkdown('[звонок](tel:+74951234567)'), '<p><a href="tel:+74951234567">звонок</a></p>');
      assert.equal(renderMarkdown('[оферта](/legal/offer)'), '<p><a href="/legal/offer">оферта</a></p>');
    });

    it('опасные ссылки (javascript:, data:, //host) превращаются в обычный текст', () => {
      for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', '//evil.com', 'vbscript:x']) {
        const html = renderMarkdown(`[клик](${url})`);
        // Главное — ссылка не создаётся (в адресе со скобками, как alert(1), может остаться лишняя «)» в тексте)
        assert.ok(!html.includes('<a'), url);
        assert.ok(!html.includes('href'), url);
        assert.ok(html.startsWith('<p>клик'), url);
      }
    });

    it('кавычка в адресе ссылки не позволяет выйти из атрибута', () => {
      const html = renderMarkdown('[x](https://e.com/"onmouseover="alert(1))');
      assert.ok(!html.includes('"onmouseover="'));
      assert.ok(html.includes('&quot;onmouseover=&quot;'));
    });

    it('служебные символы-метки во входном тексте не ломают ссылки', () => {
      const html = renderMarkdown('\u00000\u0000 [a](https://e.com)');
      assert.ok(html.includes('<a href="https://e.com"'));
    });
  });

  it('пустой текст — пустой результат', () => {
    assert.equal(renderMarkdown(''), '');
    assert.equal(renderMarkdown('\n\n  \n'), '');
  });
});
