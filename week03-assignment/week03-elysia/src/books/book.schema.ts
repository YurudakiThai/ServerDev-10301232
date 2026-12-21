import { z } from 'zod';
import {
  KeywordSchema,
  LimitSchema,
  PageSchema,
} from '../common/schemas/pagination';

// หมวดหมู่หนังสือ ใช้ร่วมกับทุกเส้นทาง (ใบงานตอน 5.1)
export const BookCategorySchema = z.enum(
  [
    'hardware',
    'system',
    'programming',
    'database',
    'network',
    'security',
    'ai',
  ],
  {
    error:
      'category ต้องเป็นหนึ่งใน hardware, system, programming, database, network, security, ai',
  },
);

// Schema เดียวเป็นแหล่งความจริงเดียวของกฎ และ Type เกิดจาก z.infer (ตอน 3.1)
// Elysia ใช้ Schema นี้เป็น Standard Schema ใน route options ได้โดยตรง
export const CreateBookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'ต้องระบุชื่อหนังสือ')
    .max(150, 'ชื่อหนังสือยาวเกิน 150 อักขระ'),
  author: z
    .string()
    .trim()
    .min(1, 'ต้องระบุชื่อผู้แต่ง')
    .max(100, 'ชื่อผู้แต่งยาวเกิน 100 อักขระ'),
  category: BookCategorySchema,
  price: z
    .number()
    .int('ราคาต้องเป็นจำนวนเต็ม')
    .min(0, 'ราคาต้องไม่ติดลบ')
    .max(10000, 'ราคาต้องไม่เกิน 10000'),
  year: z
    .number()
    .int('ปีต้องเป็นจำนวนเต็ม')
    .min(2500, 'ปี พ.ศ. ต้องตั้งแต่ 2500 ขึ้นไป')
    .max(2600, 'ปี พ.ศ. ต้องไม่เกิน 2600'),
});

// PATCH: ทุกเขตเป็นทางเลือก แต่ต้องมีอย่างน้อย 1 เขต และห้ามมีคีย์แปลกปลอม
// (ตอน 3.5) เขตข้อมูลส่วนเกินจึงถูกปฏิเสธด้วย .strict()
export const UpdateBookSchema = CreateBookSchema.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  });

export const QueryBooksSchema = z.object({
  category: BookCategorySchema.optional(),
  page: PageSchema,
  limit: LimitSchema,
});

export const SearchBooksSchema = z.object({
  q: KeywordSchema,
});

// Route Parameter: แทน ParseIntPipe ของ NestJS ด้วย z.coerce.number().int()
export const BookIdSchema = z.object({
  id: z.coerce.number().int(),
});

export type CreateBookDto = z.infer<typeof CreateBookSchema>;
export type UpdateBookDto = z.infer<typeof UpdateBookSchema>;
export type QueryBooksDto = z.infer<typeof QueryBooksSchema>;
export type SearchBooksDto = z.infer<typeof SearchBooksSchema>;
