import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 อ่าน connection string จากไฟล์นี้ ไม่ใช่จาก schema.prisma
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
  migrations: {
    path: 'prisma/migrations',
  },
});
