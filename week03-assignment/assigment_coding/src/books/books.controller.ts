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
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  CreateBookSchema,
  QueryBooksSchema,
  SearchBooksSchema,
  UpdateBookSchema,
  type CreateBookDto,
  type QueryBooksDto,
  type SearchBooksDto,
  type UpdateBookDto,
} from './schemas/book.schema.js';

@Controller({ path: 'books', version: '1' })
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  // คำตอบข้อผิดพลาดทุกเส้นทางมาจาก ZodValidationPipe ที่เดียว
  // Controller จึงไม่ต้องมี if ตรวจชนิดหรือขอบเขตข้อมูลอีก
  @Get()
  findAll(
    @Query(new ZodValidationPipe(QueryBooksSchema)) query: QueryBooksDto,
  ) {
    return this.booksService.findAll(query.category, query.page, query.limit);
  }

  // เส้นทางคงที่ต้องอยู่เหนือ :id ไม่งั้น "search" ถูกจับเป็น id
  @Get('search')
  search(
    @Query(new ZodValidationPipe(SearchBooksSchema)) query: SearchBooksDto,
  ) {
    return { data: this.booksService.search(query.q) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(CreateBookSchema)) dto: CreateBookDto) {
    return this.booksService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateBookSchema)) dto: UpdateBookDto,
  ) {
    return this.booksService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.booksService.remove(id);
  }
}
