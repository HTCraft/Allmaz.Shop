import { Controller, Get, Param } from '@nestjs/common';
import { SiteService } from './site.service';

/** Публичные данные сайта: контакты, реквизиты и опубликованные страницы */
@Controller('site')
export class SiteController {
  constructor(private readonly service: SiteService) {}

  @Get('settings')
  settings() {
    return this.service.getPublicSettings();
  }

  @Get('pages')
  pages() {
    return this.service.listPublicPages();
  }

  @Get('pages/:slug')
  page(@Param('slug') slug: string) {
    return this.service.getPublicPage(slug);
  }
}
