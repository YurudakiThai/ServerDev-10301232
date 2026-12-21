import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { MenusService } from './menus.service.js';
import { CreateMenuDto, MENU_RULES } from './dto/create-menu.dto.js';
import { UpdateMenuDto } from './dto/update-menu.dto.js';
import { parsePagination } from '../common/pagination.js';
import {
  parseKeyword,
  parseOptionalNonNegativeInt,
  parseOptionalText,
} from '../common/query-parsers.js';
import { validateBody } from '../common/body-validator.js';

@Controller({ path: 'menus', version: '1' })
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  findAll(
    @Query('shop') shop?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filter = {
      shop: parseOptionalText('shop', shop),
      maxPrice: parseOptionalNonNegativeInt('maxPrice', maxPrice),
    };
    const p = parsePagination(page, limit);
    return this.menusService.findAll(filter, p.page, p.limit);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    return { data: this.menusService.search(parseKeyword(q)) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.menusService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.menusService.create(
      validateBody<CreateMenuDto>(body, MENU_RULES, false),
    );
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.menusService.update(
      id,
      validateBody<UpdateMenuDto>(body, MENU_RULES, true),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.menusService.remove(id);
  }
}
