-- Migration 4 (โจทย์ที่ 3): เพิ่ม bookingCode ที่ห้ามซ้ำ ให้ตารางที่มี 10 แถวแล้ว
-- รับ NULL ได้ แถวเดิมจึงได้ NULL และ UNIQUE ยอมให้ NULL หลายแถว (เหมือน isbn ข้อ 4.3)
ALTER TABLE bookings ADD COLUMN "bookingCode" VARCHAR(20) NULL;
CREATE UNIQUE INDEX bookings_bookingcode_key ON bookings ("bookingCode");
