import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Пустая строка = «значение не задано» (null); пробелы по краям обрезаются */
const emptyToNull = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value));

const URL_OPTIONS = { protocols: ['http', 'https'], require_protocol: true };

export class UpdateSiteSettingsDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Название магазина не может быть пустым' })
  @MaxLength(100)
  shopName?: string;

  @IsOptional() @emptyToNull() @IsString() @MaxLength(200) legalName?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(20) inn?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(20) ogrn?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(300) legalAddress?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(300) storeAddress?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(50) phone?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(100) phoneNote?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(50) phone2?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(100) phone2Note?: string | null;
  @IsOptional() @emptyToNull() @IsEmail({}, { message: 'Некорректный email' }) @MaxLength(200) email?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(300) workingHours?: string | null;
  @IsOptional() @emptyToNull() @IsUrl(URL_OPTIONS, { message: 'Ссылка VK должна начинаться с http(s)://' }) @MaxLength(300) vkUrl?: string | null;
  @IsOptional() @emptyToNull() @IsUrl(URL_OPTIONS, { message: 'Ссылка Telegram должна начинаться с http(s)://' }) @MaxLength(300) telegramUrl?: string | null;
  @IsOptional() @emptyToNull() @IsUrl(URL_OPTIONS, { message: 'Ссылка WhatsApp должна начинаться с http(s)://' }) @MaxLength(300) whatsappUrl?: string | null;
  @IsOptional() @emptyToNull() @IsUrl(URL_OPTIONS, { message: 'Ссылка YouTube должна начинаться с http(s)://' }) @MaxLength(300) youtubeUrl?: string | null;
  @IsOptional() @emptyToNull() @IsString() @MaxLength(2000) requisites?: string | null;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateSitePageDto {
  @IsString()
  @MaxLength(60)
  @Matches(SLUG, { message: 'Адрес страницы: латиница в нижнем регистре, цифры и дефисы (например, my-page)' })
  slug!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Укажите заголовок' })
  @MaxLength(200)
  title!: string;

  @IsString()
  @MaxLength(100_000)
  content!: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;
}

export class UpdateSitePageDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Matches(SLUG, { message: 'Адрес страницы: латиница в нижнем регистре, цифры и дефисы (например, my-page)' })
  slug?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  content?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;
}

export class PreviewPageDto {
  @IsString()
  @MaxLength(100_000)
  content!: string;
}
