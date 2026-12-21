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
import { EquipmentsService } from './equipments.service.js';
import { EQUIPMENT_STATUSES, EQUIPMENT_TYPES } from './equipments.data.js';
import {
  CreateEquipmentDto,
  EQUIPMENT_RULES,
} from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';
import { parsePagination } from '../common/pagination.js';
import { parseKeyword, parseOptionalChoice } from '../common/query-parsers.js';
import { validateBody } from '../common/body-validator.js';

@Controller({ path: 'equipments', version: '1' })
export class EquipmentsController {
  constructor(private readonly equipmentsService: EquipmentsService) {}

  @Get()
  findAll(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filter = {
      type: parseOptionalChoice('type', type, EQUIPMENT_TYPES),
      status: parseOptionalChoice('status', status, EQUIPMENT_STATUSES),
    };
    const p = parsePagination(page, limit);
    return this.equipmentsService.findAll(filter, p.page, p.limit);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    return { data: this.equipmentsService.search(parseKeyword(q)) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.equipmentsService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.equipmentsService.create(
      validateBody<CreateEquipmentDto>(body, EQUIPMENT_RULES, false),
    );
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.equipmentsService.update(
      id,
      validateBody<UpdateEquipmentDto>(body, EQUIPMENT_RULES, true),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.equipmentsService.remove(id);
  }
}
