import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { SiteService } from '../../site/site.service';
import {
  CreateSitePageDto,
  PreviewPageDto,
  UpdateSitePageDto,
  UpdateSiteSettingsDto,
} from '../../site/dto/site.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/site')
export class AdminSiteController {
  constructor(private readonly service: SiteService) {}

  @Get('settings')
  getSettings() {
    return this.service.getSettings();
  }

  @Put('settings')
  updateSettings(@Body() dto: UpdateSiteSettingsDto) {
    return this.service.updateSettings(dto);
  }

  @Get('pages')
  listPages() {
    return this.service.listPages();
  }

  @Post('pages/preview')
  preview(@Body() dto: PreviewPageDto) {
    return this.service.preview(dto.content);
  }

  @Post('pages')
  createPage(@Body() dto: CreateSitePageDto) {
    return this.service.createPage(dto);
  }

  @Put('pages/:id')
  updatePage(@Param('id') id: string, @Body() dto: UpdateSitePageDto) {
    return this.service.updatePage(id, dto);
  }

  @Delete('pages/:id')
  deletePage(@Param('id') id: string) {
    return this.service.deletePage(id);
  }
}
