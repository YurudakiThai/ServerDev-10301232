/**
 * ตัวอย่างลูกค้า Eden Treaty — ใช้ Type จาก App โดยตรง
 *
 * 1) เปิดเซิร์ฟเวอร์: bun run dev
 * 2) อีกหน้าต่างหนึ่ง: bun run example:eden
 */
import { treaty } from '@elysiajs/eden';
import type { App } from '../src/app';

const host = process.env.HOST ?? 'http://localhost:3000';
const api = treaty<App>(host);

const list = await api.v1.books.get({ query: { page: 1, limit: 3 } });
if (list.error) {
  console.error('GET failed:', list.error.value);
  process.exit(1);
}

console.log(`GET /v1/books?page=1&limit=3 → ${list.status}`);
for (const book of list.data.data) {
  console.log(`  #${book.id} ${book.title}`);
}

const created = await api.v1.books.post({
  title: 'ลูกค้า Eden Treaty',
  author: 'ผู้ทดสอบ',
  category: 'programming',
  price: 250,
  year: 2567,
});
if (created.error) {
  console.error('POST failed:', created.error.value);
  process.exit(1);
}
console.log(`POST /v1/books → ${created.status} ได้รหัส ${created.data.id}`);

// ชนิดข้อมูลถูกตรวจตั้งแต่ตอนคอมไพล์: price ต้องเป็น number
// ถ้าแก้เป็น price: '250' โปรแกรมจะคอมไพล์ไม่ผ่านทันที
const invalid = await api.v1.books.get({ query: { page: 0, limit: 10 } });
console.log(`GET /v1/books?page=0 → ${invalid.status}`);
console.log(JSON.stringify(invalid.error?.value, null, 2));
