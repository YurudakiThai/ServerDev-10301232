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
import { BookingsService } from './bookings.service.js';
import { ROOMS } from './bookings.data.js';
import { BOOKING_RULES, CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { parsePagination } from '../common/pagination.js';
import {
  parseKeyword,
  parseOptionalChoice,
  parseOptionalDate,
} from '../common/query-parsers.js';
import { validateBody } from '../common/body-validator.js';

@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findAll(
    @Query('room') room?: string,
    @Query('date') date?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filter = {
      room: parseOptionalChoice('room', room, ROOMS),
      date: parseOptionalDate('date', date),
    };
    const p = parsePagination(page, limit);
    return this.bookingsService.findAll(filter, p.page, p.limit);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    return { data: this.bookingsService.search(parseKeyword(q)) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.bookingsService.create(
      validateBody<CreateBookingDto>(body, BOOKING_RULES, false),
    );
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.bookingsService.update(
      id,
      validateBody<UpdateBookingDto>(body, BOOKING_RULES, true),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.bookingsService.remove(id);
  }
}
