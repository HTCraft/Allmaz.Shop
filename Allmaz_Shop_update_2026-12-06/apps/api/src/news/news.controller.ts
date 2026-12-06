import { Controller, Get, Param, Query } from '@nestjs/common';
import { NewsService } from './news.service';
import { NewsListQueryDto } from './dto/news.dto';

/** Публичные новости. Маршрут `home` объявлен раньше `:slug`, иначе он был бы принят за адрес новости */
@Controller('news')
export class NewsController {
  constructor(private readonly service: NewsService) {}

  @Get('home')
  home() {
    return this.service.home();
  }

  @Get()
  list(@Query() query: NewsListQueryDto) {
    return this.service.list(query.page, query.limit);
  }

  @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.service.getBySlug(slug);
  }
}
