import { BodyRules } from '../../common/body-validator.js';

// ไม่มี id เพราะระบบเป็นผู้กำหนดรหัสเอง (ใบงานตอน 3.1)
export class CreateBookDto {
  title: string;
  author: string;
  category: string;
  price: number;
  year: number;
}

// ใบงานไม่กำหนดขอบเขตของ books จึงตั้งไว้กว้าง ๆ พอให้กันชนิดข้อมูลผิด
export const BOOK_RULES: BodyRules = {
  title: { kind: 'text', min: 1, max: 200 },
  author: { kind: 'text', min: 1, max: 120 },
  category: { kind: 'text', min: 1, max: 40 },
  price: { kind: 'int', min: 0, max: 100000 },
  year: { kind: 'int', min: 2400, max: 2600 },
};
