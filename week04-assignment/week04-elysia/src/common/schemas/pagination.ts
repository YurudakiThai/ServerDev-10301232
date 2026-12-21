import { z } from 'zod';

// ค่าที่อ่านจาก Query String เป็นข้อความเสมอ จึงต้องใช้ z.coerce.number()
// ก่อนตรวจขอบเขต (ใบงานตอน 3.4) ค่าเริ่มต้น 1 และ 10 ตามใบงานตอน 5.1
export const PageSchema = z.coerce
  .number({ error: 'page ต้องเป็นจำนวนเต็ม' })
  .int('page ต้องเป็นจำนวนเต็ม')
  .min(1, 'page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป')
  .default(1);

export const LimitSchema = z.coerce
  .number({ error: 'limit ต้องเป็นจำนวนเต็ม' })
  .int('limit ต้องเป็นจำนวนเต็ม')
  .min(1, 'limit ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป')
  .max(50, 'limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50')
  .default(10);

// คำค้นบังคับของทุกเส้นทาง /search หลัง trim() ต้องไม่ว่าง
export const KeywordSchema = z
  .string({ error: 'ต้องระบุคำค้น q ใน Query String' })
  .trim()
  .min(1, 'ต้องระบุคำค้น q ใน Query String');
