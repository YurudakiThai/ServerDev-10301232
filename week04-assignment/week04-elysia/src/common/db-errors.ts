import { HttpError } from './errors';

/**
 * อ่านรหัส SQLSTATE ของ PostgreSQL จากข้อผิดพลาดของ Bun.SQL
 * (Bun เก็บไว้ใน errno เช่น '23505' ส่วน code เป็นชื่อกลางของ Bun)
 */
export function sqlState(error: unknown): string | undefined {
  const e = error as { errno?: unknown; code?: unknown };
  if (typeof e?.errno === 'string') return e.errno;
  if (typeof e?.code === 'string' && /^[0-9A-Z]{5}$/.test(e.code)) return e.code;
  return undefined;
}

/**
 * แปลงข้อผิดพลาดของ PostgreSQL เป็นรูปแบบของรายวิชา (เทียบ toHttpError ข้อ 5.2)
 * unique: ตารางละหนึ่งคอลัมน์ unique ที่ผู้เรียกส่งได้ จึงระบุชื่อตรง ๆ
 */
export function toHttpError(
  error: unknown,
  unique: { field: string; message: string },
): unknown {
  if (error instanceof HttpError) return error;
  const state = sqlState(error);
  if (state === '23505') {
    // unique_violation ≙ P2002
    return new HttpError(409, 'ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว', [unique]);
  }
  if (state === '22001') {
    // string_data_right_truncation ≙ P2000 (PostgreSQL ไม่บอกชื่อคอลัมน์ จึงตอบเป็น body)
    return new HttpError(400, 'ข้อมูลที่ส่งมาไม่ถูกต้อง', [
      { field: 'body', message: 'ข้อความยาวเกินขนาดที่ฐานข้อมูลรับได้' },
    ]);
  }
  return error; // ที่เหลือเป็น 500
}
