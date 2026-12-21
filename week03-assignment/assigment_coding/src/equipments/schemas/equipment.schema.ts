import { z } from 'zod';
import {
  KeywordSchema,
  LimitSchema,
  PageSchema,
} from '../../common/schemas/pagination.schema.js';
import { EQUIPMENT_STATUSES, EQUIPMENT_TYPES } from '../equipments.data.js';

export const EquipmentTypeSchema = z.enum(EQUIPMENT_TYPES, {
  error: 'type ต้องเป็นหนึ่งใน camera, laptop, sensor, projector',
});

export const EquipmentStatusSchema = z.enum(EQUIPMENT_STATUSES, {
  error: 'status ต้องเป็นหนึ่งใน available, borrowed, repair',
});

// กฎพื้นฐานตามตารางโจทย์ที่ 1 (ตอน 6.1) แยกไว้เพื่อให้ PATCH ใช้ .partial() ต่อได้
const EquipmentFields = z.object({
  name: z
    .string({ error: 'ต้องระบุชื่ออุปกรณ์' })
    .trim()
    .min(1, 'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ')
    .max(120, 'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ'),
  type: EquipmentTypeSchema,
  status: EquipmentStatusSchema,
  pricePerDay: z
    .number({ error: 'pricePerDay ต้องเป็นตัวเลข' })
    .int('pricePerDay ต้องเป็นจำนวนเต็ม')
    .min(0, 'pricePerDay ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5000')
    .max(5000, 'pricePerDay ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5000'),
  year: z
    .number({ error: 'year ต้องเป็นตัวเลข' })
    .int('year ต้องเป็นจำนวนเต็ม')
    .min(2550, 'year ต้องเป็นจำนวนเต็มระหว่าง 2550 ถึง 2569')
    .max(2569, 'year ต้องเป็นจำนวนเต็มระหว่าง 2550 ถึง 2569'),
});

// กฎข้ามเขตข้อมูล: อุปกรณ์ที่กำลังซ่อมต้องไม่มีราคาเช่า (ใบงานตอน 6.1)
export const CreateEquipmentSchema = EquipmentFields.refine(
  (data) => data.status !== 'repair' || data.pricePerDay === 0,
  {
    message: 'อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0',
    path: ['pricePerDay'],
  },
);

// PATCH ตรวจกฎข้ามเขตข้อมูลเมื่อส่งเขตที่เกี่ยวข้องมาด้วยกันเท่านั้น
// (ไม่รู้ค่าที่มีอยู่เดิมในฐานข้อมูล จึงตรวจได้เท่าที่เห็นใน body นี้)
export const UpdateEquipmentSchema = EquipmentFields.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine(
    (data) =>
      data.status !== 'repair' ||
      data.pricePerDay === undefined ||
      data.pricePerDay === 0,
    {
      message: 'อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0',
      path: ['pricePerDay'],
    },
  );

export const QueryEquipmentsSchema = z.object({
  category: EquipmentTypeSchema.optional(),
  type: EquipmentTypeSchema.optional(),
  status: EquipmentStatusSchema.optional(),
  page: PageSchema,
  limit: LimitSchema,
});

export const SearchEquipmentsSchema = z.object({
  q: KeywordSchema,
});

export type CreateEquipmentDto = z.infer<typeof CreateEquipmentSchema>;
export type UpdateEquipmentDto = z.infer<typeof UpdateEquipmentSchema>;
export type QueryEquipmentsDto = z.infer<typeof QueryEquipmentsSchema>;
export type SearchEquipmentsDto = z.infer<typeof SearchEquipmentsSchema>;
