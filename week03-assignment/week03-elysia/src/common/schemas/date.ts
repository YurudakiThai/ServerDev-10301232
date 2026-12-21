import { z } from 'zod';

// รูปแบบถูกยังไม่พอ ต้องเป็นวันที่มีอยู่จริงตามปฏิทินด้วย (ใบงานตอน 3.6)
// 2026-02-31 มีรูปแบบถูกแต่ไม่มีในปฏิทิน จึงต้องตรวจซ้ำด้วย .refine()
export const DateStringSchema = z
  .string({ error: 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD')
  .refine((value) => {
    // รูปแบบผิดให้ .regex() รายงานไปแล้ว ไม่ต้องซ้ำด้วยข้อความของปฏิทิน
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return true;
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, 'ไม่มีวันที่นี้อยู่จริงในปฏิทิน');
