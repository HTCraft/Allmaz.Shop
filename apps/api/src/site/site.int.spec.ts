import { dbTestsEnabled } from '../../test/setup-env'; // должен быть первым импортом
import { strict as assert } from 'assert';
import { after, beforeEach, describe, it } from 'node:test';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { prisma } from '@ecommerce/database';
import { resetDb } from '../../test/db';
import { DEFAULT_PAGES } from './default-pages';
import { SiteService } from './site.service';

const suite = dbTestsEnabled ? describe : describe.skip;

suite('SiteService: настройки и страницы (нужна тестовая БД)', () => {
  const service = new SiteService();

  beforeEach(resetDb);
  after(async () => {
    await prisma.$disconnect();
  });

  const pageBySlug = (slug: string) => prisma.sitePage.findUniqueOrThrow({ where: { slug } });

  it('первое обращение создаёт настройки и стандартные страницы — скрытыми', async () => {
    const settings = await service.getSettings();

    assert.equal(settings.id, 'singleton');
    assert.equal(settings.shopName, 'Allmaz.Shop');
    const pages = await prisma.sitePage.findMany();
    assert.equal(pages.length, DEFAULT_PAGES.length);
    assert.ok(pages.every((p) => p.isPublished === false));
    assert.deepEqual(await service.listPublicPages(), []);
  });

  it('параллельные первые обращения не дублируют настройки и страницы', async () => {
    await Promise.all(Array.from({ length: 5 }, () => service.getSettings()));

    assert.equal(await prisma.siteSettings.count(), 1);
    assert.equal(await prisma.sitePage.count(), DEFAULT_PAGES.length);
  });

  it('удалённая администратором страница не возвращается', async () => {
    await service.getSettings();
    const offer = await pageBySlug('offer');
    await service.deletePage(offer.id);

    await service.getSettings();
    await service.listPages();

    assert.equal(await prisma.sitePage.count(), DEFAULT_PAGES.length - 1);
  });

  it('настройки обновляются, публично отдаются без служебного id', async () => {
    await service.updateSettings({ phone: '+7 495 000-00-00', email: 'shop@example.com', storeAddress: 'Москва, ул. Тестовая, 1' });

    const publicSettings = await service.getPublicSettings();

    assert.equal(publicSettings.phone, '+7 495 000-00-00');
    assert.equal(publicSettings.email, 'shop@example.com');
    assert.equal('id' in publicSettings, false);
    assert.equal(publicSettings.shopName, 'Allmaz.Shop');
  });

  it('значение можно очистить (null)', async () => {
    await service.updateSettings({ phone: '+7 000' });
    await service.updateSettings({ phone: null });

    assert.equal((await service.getSettings()).phone, null);
  });

  it('страницу с пометками «[УКАЖИТЕ …]» опубликовать нельзя', async () => {
    await service.getSettings();
    const privacy = await pageBySlug('privacy');

    await assert.rejects(
      () => service.updatePage(privacy.id, { isPublished: true }),
      (e: unknown) => e instanceof BadRequestException && /УКАЖИТЕ/.test(e.message),
    );
    assert.equal((await pageBySlug('privacy')).isPublished, false);
  });

  it('после правки текста страница публикуется, подстановки берутся из настроек', async () => {
    await service.updateSettings({ legalName: 'ИП Иванов И. И.', inn: '7700000000', phone: '+7 495 000-00-00' });
    const offer = await pageBySlug('offer');

    await service.updatePage(offer.id, { isPublished: true });
    const page = await service.getPublicPage('offer');

    assert.equal(page.title, 'Публичная оферта');
    assert.ok(page.html.includes('ИП Иванов И. И.'));
    assert.ok(page.html.includes('7700000000'));
    assert.ok(!page.html.includes('{{'));
    assert.deepEqual((await service.listPublicPages()).map((p) => p.slug), ['offer']);
  });

  it('скрытая и несуществующая страницы недоступны публично (404)', async () => {
    await service.getSettings();

    for (const slug of ['privacy', 'net-takoy']) {
      await assert.rejects(() => service.getPublicPage(slug), (e: unknown) => e instanceof NotFoundException);
    }
  });

  it('новая страница: создание, конфликт адреса, порядок в списке', async () => {
    await service.getSettings();
    await service.createPage({ slug: 'about', title: 'О нас', content: 'Текст', sortOrder: 5 });

    await assert.rejects(
      () => service.createPage({ slug: 'about', title: 'Другая', content: 'x' }),
      (e: unknown) => e instanceof ConflictException,
    );
    const published = await service.listPublicPages();
    assert.deepEqual(published.map((p) => p.slug), ['about']);
  });

  it('список для админки показывает, что мешает публикации', async () => {
    await service.getSettings();

    const { items, placeholders } = await service.listPages();
    const privacy = items.find((p) => p.slug === 'privacy')!;

    assert.ok(placeholders.length > 0);
    assert.equal(privacy.hasTodo, true);
    assert.ok(privacy.missingSettings.includes('legal_name'));
  });

  it('предпросмотр рендерит текст с подстановками и сообщает о незаполненном', async () => {
    await service.updateSettings({ phone: '+7 000' });

    const result = await service.preview('# Заголовок\n\nТел. {{phone}}, ИНН {{inn}} [УКАЖИТЕ: что-то]');

    assert.ok(result.html.includes('<h2>Заголовок</h2>'));
    assert.ok(result.html.includes('+7 000'));
    assert.deepEqual(result.missingSettings, ['inn']);
    assert.equal(result.hasTodo, true);
  });
});
