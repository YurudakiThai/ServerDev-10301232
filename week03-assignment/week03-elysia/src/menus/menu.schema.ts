import { z } from 'zod';
import {
  KeywordSchema,
  LimitSchema,
  PageSchema,
} from '../common/schemas/pagination';
import { MENU_CATEGORIES } from './menus.data';

export const MenuCategorySchema = z.enum(MENU_CATEGORIES, {
  error: 'category ต้องเป็นหนึ่งใน rice, noodle, drink, dessert',
});

const MenuFields = z.object({
  name: z
    .string({ error: 'ต้องระบุชื่ออาหาร' })
    .trim()
    .min(1, 'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ')
    .max(120, 'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ'),
  shop: z
    .string({ error: 'ต้องระบุชื่อร้าน' })
    .trim()
    .min(1, 'shop ต้องเป็นข้อความความยาว 1 ถึง 60 อักขระ')
    .max(60, 'shop ต้องเป็นข้อความความยาว 1 ถึง 60 อักขระ'),
  category: MenuCategorySchema,
  price: z
    .number({ error: 'price ต้องเป็นตัวเลข' })
    .int('price ต้องเป็นจำนวนเต็ม')
    .min(10, 'price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500')
    .max(500, 'price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500'),
  spicyLevel: z
    .number({ error: 'spicyLevel ต้องเป็นตัวเลข' })
    .int('spicyLevel ต้องเป็นจำนวนเต็ม')
    .min(0, 'spicyLevel ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5')
    .max(5, 'spicyLevel ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5'),
});

// กฎข้ามเขตข้อมูล: เครื่องดื่มและของหวานต้องไม่เผ็ด (ใบงานตอน 6.2)
const isNotSpicyCategory = (category: string) =>
  category === 'drink' || category === 'dessert';

export const CreateMenuSchema = MenuFields.refine(
  (data) => !isNotSpicyCategory(data.category) || data.spicyLevel === 0,
  {
    message: 'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
    path: ['spicyLevel'],
  },
);

export const UpdateMenuSchema = MenuFields.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine(
    (data) =>
      data.category === undefined ||
      data.spicyLevel === undefined ||
      !isNotSpicyCategory(data.category) ||
      data.spicyLevel === 0,
    {
      message: 'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
      path: ['spicyLevel'],
    },
  );

// ?maxPrice= (ค่าว่าง) ต้องไม่กลายเป็น 0 โดยไม่ตั้งใจ ใช้ preprocess ตามตอน 3.4
export const QueryMenusSchema = z.object({
  category: MenuCategorySchema.optional(),
  shop: z
    .string({ error: 'shop ต้องเป็นข้อความ' })
    .trim()
    .min(1, 'shop ต้องไม่เป็นค่าว่าง')
    .optional(),
  maxPrice: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.coerce
      .number({ error: 'maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป' })
      .int('maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป')
      .min(0, 'maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป')
      .optional(),
  ),
  page: PageSchema,
  limit: LimitSchema,
});

export const SearchMenusSchema = z.object({
  q: KeywordSchema,
});

export const MenuIdSchema = z.object({
  id: z.coerce.number().int(),
});

export type CreateMenuDto = z.infer<typeof CreateMenuSchema>;
export type UpdateMenuDto = z.infer<typeof UpdateMenuSchema>;
export type QueryMenusDto = z.infer<typeof QueryMenusSchema>;
export type SearchMenusDto = z.infer<typeof SearchMenusSchema>;
