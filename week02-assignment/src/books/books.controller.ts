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
import { BooksService } from './books.service.js';
import { BOOK_RULES, CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { parsePagination } from '../common/pagination.js';
import { parseKeyword } from '../common/query-parsers.js';
import { validateBody } from '../common/body-validator.js';

@Controller({ path: 'books', version: '1' })
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  findAll(
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const p = parsePagination(page, limit);
    return this.booksService.findAll(category, p.page, p.limit);
  }

  // เส้นทางคงที่ต้องอยู่เหนือ :id ไม่งั้น "search" ถูกจับเป็น id → 400 (ใบงานตอน 2.6)
  @Get('search')
  search(@Query('q') q?: string) {
    return { data: this.booksService.search(parseKeyword(q)) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.booksService.create(
      validateBody<CreateBookDto>(body, BOOK_RULES, false),
    );
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.booksService.update(
      id,
      validateBody<UpdateBookDto>(body, BOOK_RULES, true),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.booksService.remove(id);
  }
}
