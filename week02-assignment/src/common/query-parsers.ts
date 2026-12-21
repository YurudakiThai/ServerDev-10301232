import { BadRequestException } from '@nestjs/common';

// ตัวกรองไม่บังคับ: ไม่ส่งมา = ไม่กรอง แต่ถ้าส่งมาแล้วค่าผิดต้องได้ 400 ไม่ใช่ผลว่างเงียบ ๆ
export function parseOptionalChoice<T extends string>(
  name: string,
  raw: string | undefined,
  choices: readonly T[],
): T | undefined {
  if (raw === undefined) return undefined;
  if (!choices.includes(raw as T)) {
    throw new BadRequestException(`${name} ต้องเป็นหนึ่งใน ${choices.join(', ')}`);
  }
  return raw as T;
}

export function parseOptionalText(
  name: string,
  raw?: string,
): string | undefined {
  if (raw === undefined) return undefined;
  if (raw.trim() === '') {
    throw new BadRequestException(`${name} ต้องไม่เป็นค่าว่าง`);
  }
  return raw.trim();
}

export function parseOptionalNonNegativeInt(
  name: string,
  raw?: string,
): number | undefined {
  if (raw === undefined) return undefined;
  const num = Number(raw);
  // raw.trim() === '' กันกรณี ?maxPrice= ที่ Number('') ให้ 0
  if (raw.trim() === '' || !Number.isInteger(num) || num < 0) {
    throw new BadRequestException(`${name} ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป`);
  }
  return num;
}

export function parseOptionalDate(
  name: string,
  raw?: string,
): string | undefined {
  if (raw === undefined) return undefined;
  if (!isValidDate(raw)) {
    throw new BadRequestException(`${name} ต้องอยู่ในรูปแบบ YYYY-MM-DD`);
  }
  return raw;
}

// คำค้นบังคับต้องมี เพราะเส้นทาง search ที่ไม่มีคำค้นไม่มีความหมาย
export function parseKeyword(raw?: string): string {
  if (raw === undefined || raw.trim() === '') {
    throw new BadRequestException('ต้องระบุคำค้น q ใน Query String');
  }
  return raw.trim();
}

// รูปแบบถูกยังไม่พอ ต้องเป็นวันที่มีจริงด้วย เช่น 2026-02-30 ต้องไม่ผ่าน
export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
