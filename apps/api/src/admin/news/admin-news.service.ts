import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { join } from 'path';
import { unlink } from 'fs/promises';
import { prisma } from '@ecommerce/database';
import { slugify } from '@ecommerce/shared';
import { CreateNewsDto, UpdateNewsDto } from '../../news/dto/news.dto';
import { newsSlugCandidate, newsStatus } from '../../news/news-home';
import { newsImageUrl } from '../../news/news.service';
import { AdminPaginationQueryDto, buildPagination } from '../dto/pagination.dto';
import { UPLOADS_DIR } from '../../media/uploads-dir';
import {
  RemoteStorageError,
  deleteFromRemoteStorage,
  isRemoteStorageEnabled,
  isRemoteUrl,
  removeLocalFile,
  uploadToRemoteStorage,
} from '../../media/remote-storage';

type NewsRow = NonNullable<Awaited<ReturnType<typeof prisma.news.findUnique>>>;

/** Для админки: исходное значение imageUrl (его правят в форме), готовый адрес картинки и статус */
function toAdminNews(n: NewsRow) {
  return {
    ...n,
    imageSrc: newsImageUrl(n.imageUrl),
    status: newsStatus(n.isPublished, n.publishedAt),
  };
}

@Injectable()
export class AdminNewsService {
  async list(query: AdminPaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = query.search
      ? { title: { contains: query.search.trim(), mode: 'insensitive' as const } }
      : {};

    const [items, total] = await Promise.all([
      prisma.news.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.news.count({ where }),
    ]);
    return { items: items.map(toAdminNews), pagination: buildPagination(page, limit, total) };
  }

  async create(dto: CreateNewsDto) {
    const slug = dto.slug ? await this.assertSlugFree(dto.slug) : await this.generateSlug(dto.title);
    const news = await prisma.news.create({
      data: {
        slug,
        title: dto.title,
        summary: dto.summary ?? null,
        content: dto.content,
        imageUrl: dto.imageUrl ?? null,
        isPublished: dto.isPublished ?? true,
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : undefined,
      },
    });
    return toAdminNews(news);
  }

  async update(id: string, dto: UpdateNewsDto) {
    const current = await prisma.news.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Новость не найдена');
    if (dto.slug !== undefined && dto.slug !== current.slug) await this.assertSlugFree(dto.slug, id);

    const news = await prisma.news.update({
      where: { id },
      data: {
        title: dto.title,
        slug: dto.slug,
        summary: dto.summary,
        content: dto.content,
        imageUrl: dto.imageUrl,
        isPublished: dto.isPublished,
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : undefined,
      },
    });

    // Обложку заменили или убрали — старый загруженный файл больше не нужен
    if (dto.imageUrl !== undefined && current.imageUrl && current.imageUrl !== news.imageUrl) {
      await this.deleteUploadedFile(current.imageUrl);
    }
    return toAdminNews(news);
  }

  async remove(id: string) {
    const news = await prisma.news.findUnique({ where: { id } });
    if (!news) throw new NotFoundException('Новость не найдена');
    await prisma.news.delete({ where: { id } });
    if (news.imageUrl) await this.deleteUploadedFile(news.imageUrl);
    return { deleted: true };
  }

  /** Загрузка обложки: возвращает значение для поля imageUrl и готовый адрес для предпросмотра */
  async uploadImage(file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Файл не передан');

    let url = `/uploads/${file.filename}`;
    if (isRemoteStorageEnabled()) {
      try {
        url = await uploadToRemoteStorage(file, 'news');
      } catch (err) {
        if (err instanceof RemoteStorageError) {
          throw err.quotaExceeded
            ? new BadRequestException('Хранилище файлов заполнено')
            : new BadGatewayException(err.message);
        }
        throw err;
      } finally {
        await removeLocalFile(file.path);
      }
    }
    return { url, src: newsImageUrl(url) };
  }

  private async assertSlugFree(slug: string, excludeId?: string): Promise<string> {
    const existing = await prisma.news.findUnique({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(`Новость с адресом «${slug}» уже существует`);
    }
    return slug;
  }

  private async generateSlug(title: string): Promise<string> {
    const base = slugify(title);
    for (let attempt = 1; attempt <= 100; attempt++) {
      const candidate = newsSlugCandidate(base, attempt);
      if (!(await prisma.news.findUnique({ where: { slug: candidate } }))) return candidate;
    }
    return newsSlugCandidate(base, Date.now());
  }

  /** Удаляет файл обложки: из внешнего хранилища (ссылка CDN) или из uploads/ ("/uploads/xxx.jpg") */
  private async deleteUploadedFile(url: string) {
    if (isRemoteUrl(url)) {
      if (isRemoteStorageEnabled()) await deleteFromRemoteStorage(url);
      return;
    }
    if (!url.startsWith('/uploads/')) return;
    try {
      await unlink(join(UPLOADS_DIR, url.replace('/uploads/', '')));
    } catch {
      // Файла уже нет на диске — не критично
    }
  }
}
