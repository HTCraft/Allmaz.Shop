import 'reflect-metadata';
import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateSitePageDto, UpdateSitePageDto, UpdateSiteSettingsDto } from './site.dto';

/** Как ValidationPipe({ transform: true }): преобразование, затем проверка. Возвращает объект и тексты ошибок */
async function check<T extends object>(cls: new () => T, plain: Record<string, unknown>) {
  const instance = plainToInstance(cls, plain);
  const errors = await validate(instance, { whitelist: true });
  return { instance, messages: errors.flatMap((e) => Object.values(e.constraints ?? {})) };
}

describe('UpdateSiteSettingsDto', () => {
  it('пустые и состоящие из пробелов поля становятся null («не задано»), значения обрезаются', async () => {
    const { instance, messages } = await check(UpdateSiteSettingsDto, {
      phone: '  +7 495 000-00-00  ',
      phone2: '   ',
      email: '',
      vkUrl: '',
      requisites: '',
    });
    assert.deepEqual(messages, []);
    assert.equal(instance.phone, '+7 495 000-00-00');
    assert.equal(instance.phone2, null);
    assert.equal(instance.email, null);
    assert.equal(instance.vkUrl, null);
    assert.equal(instance.requisites, null);
  });

  it('поля, которых нет в запросе, остаются undefined (не затирают сохранённое)', async () => {
    const { instance } = await check(UpdateSiteSettingsDto, { phone: '+7 000' });
    assert.equal(instance.email, undefined);
    assert.equal(instance.shopName, undefined);
  });

  it('некорректный email отклоняется, корректный проходит', async () => {
    assert.ok((await check(UpdateSiteSettingsDto, { email: 'не-почта' })).messages.some((m) => /email/i.test(m)));
    assert.deepEqual((await check(UpdateSiteSettingsDto, { email: 'shop@example.com' })).messages, []);
  });

  it('ссылки на соцсети — только http(s) с протоколом', async () => {
    assert.deepEqual((await check(UpdateSiteSettingsDto, { vkUrl: 'https://vk.com/shop' })).messages, []);
    for (const bad of ['vk.com/shop', 'javascript:alert(1)', 'ftp://x.ru/a']) {
      const { messages } = await check(UpdateSiteSettingsDto, { telegramUrl: bad });
      assert.ok(messages.length > 0, bad);
    }
  });

  it('название магазина нельзя сделать пустым', async () => {
    const { messages } = await check(UpdateSiteSettingsDto, { shopName: '   ' });
    assert.ok(messages.some((m) => /не может быть пустым/.test(m)));
  });
});

describe('CreateSitePageDto / UpdateSitePageDto', () => {
  const valid = { slug: 'about-us', title: 'О нас', content: 'Текст' };

  it('корректная страница проходит', async () => {
    assert.deepEqual((await check(CreateSitePageDto, valid)).messages, []);
  });

  it('адрес страницы: только строчная латиница, цифры и одиночные дефисы', async () => {
    for (const slug of ['About', 'о-нас', 'a b', 'a_b', '-a', 'a-', 'a--b', '../etc', '']) {
      const { messages } = await check(CreateSitePageDto, { ...valid, slug });
      assert.ok(messages.length > 0, `«${slug}» должен отклоняться`);
    }
    for (const slug of ['offer', 'a1', 'privacy-policy', '2024-rules']) {
      assert.deepEqual((await check(CreateSitePageDto, { ...valid, slug })).messages, [], slug);
    }
  });

  it('заголовок обязателен и обрезается', async () => {
    assert.ok((await check(CreateSitePageDto, { ...valid, title: '   ' })).messages.length > 0);
    assert.equal((await check(CreateSitePageDto, { ...valid, title: '  О нас  ' })).instance.title, 'О нас');
  });

  it('при обновлении все поля необязательны, но проверяются, если переданы', async () => {
    assert.deepEqual((await check(UpdateSitePageDto, {})).messages, []);
    assert.deepEqual((await check(UpdateSitePageDto, { isPublished: true })).messages, []);
    assert.ok((await check(UpdateSitePageDto, { slug: 'Bad Slug' })).messages.length > 0);
    assert.ok((await check(UpdateSitePageDto, { sortOrder: -1 })).messages.length > 0);
  });
});
