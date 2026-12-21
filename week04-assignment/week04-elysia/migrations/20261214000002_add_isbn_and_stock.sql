-- Migration 2: เพิ่มคอลัมน์ให้ตารางที่มีข้อมูลแล้ว (ข้อ 4.3 ทางแก้ที่ 1)
-- isbn รับ NULL แถวเดิมจึงได้ NULL และ UNIQUE ยอมให้ NULL ซ้ำได้
-- stock ต้องมี DEFAULT 0 ไม่งั้น PostgreSQL ปฏิเสธ เพราะแถวเดิมไม่มีค่าให้คอลัมน์ NOT NULL
ALTER TABLE books
  ADD COLUMN isbn  VARCHAR(17) NULL,
  ADD COLUMN stock INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX books_isbn_key ON books (isbn);
