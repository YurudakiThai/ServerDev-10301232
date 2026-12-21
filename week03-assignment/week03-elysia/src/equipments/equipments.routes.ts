import { Elysia, status } from 'elysia';
import {
  CreateEquipmentSchema,
  EquipmentIdSchema,
  QueryEquipmentsSchema,
  SearchEquipmentsSchema,
  UpdateEquipmentSchema,
} from './equipment.schema';
import { EquipmentsService } from './equipments.service';

export const equipmentsRoutes = () =>
  new Elysia({ prefix: '/equipments', name: 'equipments' })
    .decorate('equipments', new EquipmentsService())

    .get(
      '',
      ({ equipments, query }) =>
        equipments.findAll(
          // ใบงานตอน 6.1 เรียกตัวกรองนี้ว่า category ส่วนใบงานที่ 2 ใช้ชื่อ type
          { type: query.type ?? query.category, status: query.status },
          query.page,
          query.limit,
        ),
      {
        query: QueryEquipmentsSchema,
        detail: {
          tags: ['equipments'],
          summary: 'รายการอุปกรณ์ (กรอง type/category และ status)',
        },
      },
    )

    .get(
      '/search',
      ({ equipments, query }) => ({ data: equipments.search(query.q) }),
      {
        query: SearchEquipmentsSchema,
        detail: { tags: ['equipments'], summary: 'ค้นหาอุปกรณ์จากชื่อ' },
      },
    )

    .get('/:id', ({ equipments, params }) => equipments.findOne(params.id), {
      params: EquipmentIdSchema,
      detail: { tags: ['equipments'], summary: 'อ่านอุปกรณ์รายตัว' },
    })

    .post('', ({ equipments, body }) => status(201, equipments.create(body)), {
      body: CreateEquipmentSchema,
      detail: {
        tags: ['equipments'],
        summary: 'สร้างอุปกรณ์ใหม่ (กฎ: repair → pricePerDay = 0)',
      },
    })

    .patch(
      '/:id',
      ({ equipments, params, body }) => equipments.update(params.id, body),
      {
        params: EquipmentIdSchema,
        body: UpdateEquipmentSchema,
        detail: { tags: ['equipments'], summary: 'แก้ไขอุปกรณ์บางเขตข้อมูล' },
      },
    )

    .delete(
      '/:id',
      ({ equipments, params }) => {
        equipments.remove(params.id);
        return status(204);
      },
      {
        params: EquipmentIdSchema,
        detail: { tags: ['equipments'], summary: 'ลบอุปกรณ์' },
      },
    );
