import { BadRequestException } from '@nestjs/common';
import { isValidDate } from './query-parsers.js';

// กฎของแต่ละเขตข้อมูลที่ API ยอมรับ (สัญญาของ DTO) ประกาศเป็นข้อมูล ใช้ตรวจได้ทั้ง POST และ PATCH
export type FieldRule =
  | { kind: 'text'; min: number; max: number }
  | { kind: 'choice'; values: readonly string[] }
  | { kind: 'int'; min: number; max: number }
  | { kind: 'date' };

export type BodyRules = Record<string, FieldRule>;

// TypeScript type หายไปตอนรันจริง ค่าใน body จึงต้องตรวจเองทุกครั้ง
// partial = true สำหรับ PATCH (ส่งเฉพาะเขตที่จะแก้) / false สำหรับ POST (ต้องส่งครบ)
export function validateBody<T>(
  body: unknown,
  rules: BodyRules,
  partial: boolean,
): T {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException('body ต้องเป็นอ็อบเจกต์ JSON');
  }
  const input = body as Record<string, unknown>;

  // ปฏิเสธเขตข้อมูลที่ไม่อยู่ใน DTO เช่น id ที่ระบบต้องเป็นผู้กำหนดเอง (ใบงานตอน 3.1)
  for (const key of Object.keys(input)) {
    if (!(key in rules)) {
      throw new BadRequestException(`ไม่รับเขตข้อมูล ${key}`);
    }
  }

  const result: Record<string, unknown> = {};
  for (const [name, rule] of Object.entries(rules)) {
    const value = input[name];
    if (value === undefined) {
      if (partial) continue;
      throw new BadRequestException(`ต้องระบุ ${name}`);
    }
    result[name] = checkField(name, value, rule);
  }

  if (partial && Object.keys(result).length === 0) {
    throw new BadRequestException('ต้องส่งเขตข้อมูลที่ต้องการแก้อย่างน้อยหนึ่งเขต');
  }
  return result as T;
}

function checkField(name: string, value: unknown, rule: FieldRule): unknown {
  switch (rule.kind) {
    case 'text': {
      const text = typeof value === 'string' ? value.trim() : '';
      if (
        typeof value !== 'string' ||
        text.length < rule.min ||
        text.length > rule.max
      ) {
        throw new BadRequestException(
          `${name} ต้องเป็นข้อความความยาว ${rule.min} ถึง ${rule.max} อักขระ`,
        );
      }
      return text;
    }
    case 'choice':
      if (typeof value !== 'string' || !rule.values.includes(value)) {
        throw new BadRequestException(
          `${name} ต้องเป็นหนึ่งใน ${rule.values.join(', ')}`,
        );
      }
      return value;
    case 'int':
      // typeof === 'number' ทำให้ "300" (ข้อความ) ไม่ผ่าน เพราะ JSON แยกชนิดตัวเลขกับข้อความได้
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < rule.min ||
        value > rule.max
      ) {
        throw new BadRequestException(
          `${name} ต้องเป็นจำนวนเต็มระหว่าง ${rule.min} ถึง ${rule.max}`,
        );
      }
      return value;
    case 'date':
      if (typeof value !== 'string' || !isValidDate(value)) {
        throw new BadRequestException(`${name} ต้องอยู่ในรูปแบบ YYYY-MM-DD`);
      }
      return value;
  }
}
