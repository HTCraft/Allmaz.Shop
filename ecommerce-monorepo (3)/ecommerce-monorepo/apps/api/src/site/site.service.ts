import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@ecommerce/database';
import { DEFAULT_PAGES } from './default-pages';
import { renderMarkdown } from './markdown';
import {
  PLACEHOLDERS,
  PlaceholderValues,
  fillPlaceholders,
  hasTodoMarks,
  missingPlaceholders,
} from './placeholders';
import { CreateSitePageDto, UpdateSiteSettingsDto, UpdateSitePageDto } from './dto/site.dto';

type Settings = NonNullable<Awaited<ReturnType<typeof prisma.siteSettings.findUnique>>>;

const SINGLETON = 'singleton';

/** Значения для подстановок {{...}} в текстах страниц */
export function placeholderValues(settings: Settings): PlaceholderValues {
  return {
    shop_name: settings.shopName,
    legal_name: settings.legalName,
    inn: settings.inn,
    ogrn: settings.ogrn,
    legal_address: settings.legalAddress,
    store_address: settings.storeAddress,
    phone: settings.phone,
    email: settings.email,
    working_hours: settings.workingHours,
    requisites: settings.requisites,
    site_url: process.env['FRONTEND_URL']?.split(',')[0]?.trim() || '',
  };
}

@Injectable()
export class SiteService {
  /**
   * Настройки — единственная запись. При первом обращении она создаётся вместе с черновиками
   * стандартных страниц (один раз: удалённые администратором страницы потом не возвращаются).
   */
  async getSettings(): Promise<Settings> {
    const existing = await prisma.siteSettings.findUnique({ where: { id: SINGLETON } });
    if (existing) return existing;

    try {
      return await prisma.$transaction(async (tx) => {
        const created = await tx.siteSettings.create({ data: { id: SINGLETON } });
        await tx.sitePage.createMany({
          data: DEFAULT_PAGES.map((p) => ({ ...p, isPublished: false })),
          skipDuplicates: true,
        });
        return created;
      });
    } catch (error) {
      // Два запроса создавали запись одновременно — берём ту, что создал соперник
      if ((error as { code?: string })?.code === 'P2002') {
        return prisma.siteSettings.findUniqueOrThrow({ where: { id: SINGLETON } });
      }
      throw error;
    }
  }

  async updateSettings(dto: UpdateSiteSettingsDto) {
    await this.getSettings();
    const { shopName, ...rest } = dto;
    return prisma.siteSettings.update({
      where: { id: SINGLETON },
      data: { ...rest, ...(shopName === undefined ? {} : { shopName }) },
    });
  }

  // ---------- публичная часть ----------

  async getPublicSettings() {
    const { id: _id, ...settings } = await this.getSettings();
    return settings;
  }

  listPublicPages() {
    return prisma.sitePage.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      select: { slug: true, title: true },
    });
  }

  async getPublicPage(slug: string) {
    const page = await prisma.sitePage.findFirst({ where: { slug, isPublished: true } });
    if (!page) throw new NotFoundException('Страница не найдена');
    const settings = await this.getSettings();
    return {
      slug: page.slug,
      title: page.title,
      html: renderMarkdown(fillPlaceholders(page.content, placeholderValues(settings))),
      updatedAt: page.updatedAt,
    };
  }

  // ---------- администрирование страниц ----------

  async listPages() {
    const [settings, pages] = await Promise.all([
      this.getSettings(),
      prisma.sitePage.findMany({ orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }] }),
    ]);
    const values = placeholderValues(settings);
    return {
      placeholders: PLACEHOLDERS,
      items: pages.map((p) => ({
        ...p,
        // Что мешает публикации: незаполненные места шаблона и подстановки без данных в настройках
        hasTodo: hasTodoMarks(p.content),
        missingSettings: missingPlaceholders(p.content, values),
      })),
    };
  }

  async createPage(dto: CreateSitePageDto) {
    this.assertPublishable(dto.content, dto.isPublished ?? true);
    try {
      return await prisma.sitePage.create({
        data: {
          slug: dto.slug,
          title: dto.title,
          content: dto.content,
          isPublished: dto.isPublished ?? true,
          sortOrder: dto.sortOrder ?? 100,
        },
      });
    } catch (error) {
      this.rethrowSlugConflict(error, dto.slug);
    }
  }

  async updatePage(id: string, dto: UpdateSitePageDto) {
    const current = await prisma.sitePage.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Страница не найдена');

    this.assertPublishable(dto.content ?? current.content, dto.isPublished ?? current.isPublished);
    try {
      return await prisma.sitePage.update({ where: { id }, data: dto });
    } catch (error) {
      this.rethrowSlugConflict(error, dto.slug ?? current.slug);
    }
  }

  async deletePage(id: string) {
    const page = await prisma.sitePage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Страница не найдена');
    await prisma.sitePage.delete({ where: { id } });
    return { deleted: true };
  }

  /** Предпросмотр: тот же рендер, что и на сайте, с подстановкой текущих настроек */
  async preview(content: string) {
    const settings = await this.getSettings();
    const values = placeholderValues(settings);
    return {
      html: renderMarkdown(fillPlaceholders(content, values)),
      missingSettings: missingPlaceholders(content, values),
      hasTodo: hasTodoMarks(content),
    };
  }

  /** Страницу с неснятыми пометками «[УКАЖИТЕ …]» опубликовать нельзя — иначе клиенты увидят заготовку */
  private assertPublishable(content: string, willBePublished: boolean) {
    if (willBePublished && hasTodoMarks(content)) {
      throw new BadRequestException(
        'В тексте остались пометки «[УКАЖИТЕ …]». Заполните их (и удалите пометки) перед публикацией страницы.',
      );
    }
  }

  private rethrowSlugConflict(error: unknown, slug: string): never {
    if ((error as { code?: string })?.code === 'P2002') {
      throw new ConflictException(`Страница с адресом «${slug}» уже существует`);
    }
    throw error;
  }
}
