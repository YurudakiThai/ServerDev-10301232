import { z } from 'zod';
import { DateStringSchema } from '../common/schemas/date';
import {
  KeywordSchema,
  LimitSchema,
  PageSchema,
} from '../common/schemas/pagination';
import { ROOMS } from './bookings.data';

export const RoomSchema = z.enum(ROOMS, {
  error: 'room ต้องเป็นหนึ่งใน R301, R302, R401, R402',
});

const BookingFields = z.object({
  room: RoomSchema,
  bookedBy: z
    .string({ error: 'ต้องระบุชื่อผู้จอง' })
    .trim()
    .min(1, 'bookedBy ต้องเป็นข้อความความยาว 1 ถึง 80 อักขระ')
    .max(80, 'bookedBy ต้องเป็นข้อความความยาว 1 ถึง 80 อักขระ'),
  date: DateStringSchema,
  startHour: z
    .number({ error: 'startHour ต้องเป็นตัวเลข' })
    .int('startHour ต้องเป็นจำนวนเต็ม')
    .min(8, 'startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18')
    .max(18, 'startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18'),
  hours: z
    .number({ error: 'hours ต้องเป็นตัวเลข' })
    .int('hours ต้องเป็นจำนวนเต็ม')
    .min(1, 'hours ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 4')
    .max(4, 'hours ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 4'),
  // ใบงานที่ 4 โจทย์ที่ 3: รหัสการจองห้ามซ้ำ (Zod ตรวจรูปแบบ ส่วนความซ้ำให้ MySQL ตรวจ)
  bookingCode: z
    .string()
    .trim()
    .min(1, 'bookingCode ต้องไม่เป็นข้อความว่าง')
    .max(20, 'bookingCode ต้องยาวไม่เกิน 20 อักขระ')
    .optional(),
});

// กฎข้ามเขตข้อมูล: เวลาสิ้นสุด (startHour + hours) ต้องไม่เกิน 20 นาฬิกา
export const CreateBookingSchema = BookingFields.refine(
  (data) => data.startHour + data.hours <= 20,
  {
    message: 'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
    path: ['hours'],
  },
);

export const UpdateBookingSchema = BookingFields.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine(
    (data) =>
      data.startHour === undefined ||
      data.hours === undefined ||
      data.startHour + data.hours <= 20,
    {
      message: 'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
      path: ['hours'],
    },
  );

export const QueryBookingsSchema = z.object({
  room: RoomSchema.optional(),
  date: DateStringSchema.optional(),
  page: PageSchema,
  limit: LimitSchema,
});

export const SearchBookingsSchema = z.object({
  q: KeywordSchema,
});

// id ต้องอยู่ในช่วงของชนิด INT ของ MySQL
export const BookingIdSchema = z.object({
  id: z
    .string()
    .regex(/^-?\d+$/, 'id ต้องเป็นจำนวนเต็ม')
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(-2_147_483_648, 'id อยู่นอกช่วงของชนิด INT')
        .max(2_147_483_647, 'id อยู่นอกช่วงของชนิด INT'),
    ),
});

export type CreateBookingDto = z.infer<typeof CreateBookingSchema>;
export type UpdateBookingDto = z.infer<typeof UpdateBookingSchema>;
export type QueryBookingsDto = z.infer<typeof QueryBookingsSchema>;
export type SearchBookingsDto = z.infer<typeof SearchBookingsSchema>;
