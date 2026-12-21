## 2026-12-14 10:01

Prisma supports
PostgreSQL, MySQL, SQLite, SQL Server, MongoDB and CockroachDB.
DATAASE_URL = "mysql://books_dev:local_dev_pass@127.0.0.1:3306/books_db"
ห้ามโยน ส่วน local_dev_pass ใช้ git ignore
ถ้าไม่มีไฟล์นี้ ขึ้นจะไปใช้อย่างไร คําตอบคือ สร้างในส่วน books_dev (ยังไงนะ?)
  เหมือนจะเป็นการสร้างฐานข้อมูลจริง ออกแบบ table ได้ง่าย เช่น ใน MySQL เป็น Tables จริง ๆ ออกมา
  มีการจดใน การทําของ prisma ใน _prisma_migrations
  ปัญหาจะเกิด migrade ถ้าไม่ซิงค์ ทั้งหมด ผ่าน migrade
  ต้องมีการถึงร่องรอยไว้ ใน log จะได้ใช้ version ได้ถูก
ดูจากหน้า จอ projector
docker run -d --name books-mysql -p 127.0.0.1:3306:3306 -e MYSQL_ROOT_PASSWORD=root_dev_pass -v books-mysql-data:/var/lib/mysql mysql:8.4 --character-set-server=utf8mb4
     --collation-server=utf8mb4_unicode_ci 2>&1 | tail -2

คําสั่ง prisma migrate reset คือ การลบข้อมูล tables ใน DB ทั้งหมด เรียกคืนด้วย seed

ข้อ 5.1 ให้ใช้โปรเจค week03 ต่อ
  ใน books.schema.ts

  เติม SearchBooksSchema
      BookIdSchema
  เปลียน algorithm ใหม่ ใน books.service.ts ทั้งชุด ถึงหน้า return error เช่น  findALL (ค้นหาการเชี่อมต่อ ), serach
  ตัวอย่าง

   ``` typescript
  return this.prisma.$transaction
    
  ```

  การ update, search, remove ทุกอย่างเปลี่ยนใหม่หมด มีคําสั่งที่คล้ายกับ query
  เปลี่ยนอีก ใน ฺbooks.controller.ts
  run ด้วย book.http
  เอาขึ้น git ด้วย
  โจทย์ให้ทําข้อเดียว ข้อไหนก็ได้
อาทิตย์ต่อไป เป็น table การเชื่อม tables เข้าด้วยกัน เหมือน Primary Key กับ Foren Key
