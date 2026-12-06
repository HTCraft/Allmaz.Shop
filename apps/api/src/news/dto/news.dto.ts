import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Пустая строка = «значение не задано» (null); пробелы по краям обрезаются */
const emptyToNull = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value));
const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Обложка: ссылка хранилища/внешняя (http, https) или файл из локальной папки uploads */
const IMAGE_URL = /^(https?:\/\/\S+|\/uploads\/\S+)$/;
const IMAGE_MESSAGE = 'Обложка: ссылка, начинающаяся с http(s)://, или загруженный файл';

export class CreateNewsDto {
  @trim()
  @IsString()
  @MinLength(1, { message: 'Укажите заголовок' })
  @MaxLength(200)
  title!: string;

  /** Не указан — берётся из заголовка */
  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(60)
  @Matches(SLUG, { message: 'Адрес новости: латиница в нижнем регистре, цифры и дефисы (например, new-collection)' })
  slug?: string | null;

  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  summary?: string | null;

  @IsString()
  @MinLength(1, { message: 'Напишите текст новости' })
  @MaxLength(100_000)
  content!: string;

  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  @Matches(IMAGE_URL, { message: IMAGE_MESSAGE })
  imageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  /** Дата публикации; в будущем — отложенная публикация. Не указана — «сейчас» */
  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}

export class UpdateNewsDto {
  @IsOptional()
  @trim()
  @IsString()
  @MinLength(1, { message: 'Заголовок не может быть пустым' })
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Matches(SLUG, { message: 'Адрес новости: латиница в нижнем регистре, цифры и дефисы (например, new-collection)' })
  slug?: string;

  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  summary?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Текст новости не может быть пустым' })
  @MaxLength(100_000)
  content?: string;

  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  @Matches(IMAGE_URL, { message: IMAGE_MESSAGE })
  imageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}

export class NewsListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 12;
}
