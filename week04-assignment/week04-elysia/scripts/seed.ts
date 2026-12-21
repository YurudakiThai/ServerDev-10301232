import { bookings } from '../src/bookings/bookings.data';
import { books } from '../src/books/books.data';
import { sql } from '../src/db/db';

try {
  // transaction: ทั้งชุดสำเร็จหรือล้มพร้อมกัน
  await sql.begin(async (tx) => {
    for (const b of books) {
      // ON CONFLICT DO NOTHING ≙ upsert + update: {} → รันซ้ำได้ ไม่ทับข้อมูลที่มีอยู่
      await tx`INSERT INTO books (id, title, author, category, price, year)
               VALUES (${b.id}, ${b.title}, ${b.author}, ${b.category}, ${b.price}, ${b.year})
               ON CONFLICT (id) DO NOTHING`;
    }
    // ใส่ id เองแล้วตัวนับ IDENTITY ไม่ขยับ ต้องเลื่อนให้เลยค่าสูงสุด ไม่งั้น POST แรกได้ id 1 ซ้ำ
    await tx`SELECT setval(pg_get_serial_sequence('books', 'id'), (SELECT MAX(id) FROM books))`;
  });
  console.log('ข้อมูลตั้งต้น books พร้อมแล้ว', books.length, 'รายการ');

  // โจทย์ที่ 3: ข้ามไปถ้ายังไม่ได้สร้างตาราง bookings (รัน seed ระหว่าง Migration 2 กับ 3 ได้)
  const [{ exists }] = await sql`SELECT to_regclass('bookings') IS NOT NULL AS exists`;
  if (exists) {
    await sql.begin(async (tx) => {
      for (const b of bookings) {
        await tx`INSERT INTO bookings (id, room, "bookedBy", date, "startHour", hours)
                 VALUES (${b.id}, ${b.room}, ${b.bookedBy}, ${b.date}, ${b.startHour}, ${b.hours})
                 ON CONFLICT (id) DO NOTHING`;
      }
      await tx`SELECT setval(pg_get_serial_sequence('bookings', 'id'), (SELECT MAX(id) FROM bookings))`;
    });
    console.log('ข้อมูลตั้งต้น bookings พร้อมแล้ว', bookings.length, 'รายการ');
  }
} finally {
  await sql.close();
}
