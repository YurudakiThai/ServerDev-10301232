import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');

/**
 * Prisma 7 ไม่ใช้ Rust query engine ในโปรเซสแล้ว ต้องส่ง driver adapter เข้าไป
 * ตัวเดียวทั้งโปรเซส (เทียบ PrismaService ที่ extends PrismaClient ใน NestJS)
 * เปิดดูคำสั่ง SQL ที่ Prisma ส่งจริงได้ด้วย PRISMA_LOG=query bun run start (ใบงานข้อ 1.2)
 */
const adapter = new PrismaPg({ connectionString: url });

export const prisma = new PrismaClient({
  adapter,
  log: [{ emit: 'event', level: 'query' }],
});

if (process.env.PRISMA_LOG === 'query') {
  prisma.$on('query', (event) => {
    console.log(`\n[prisma] ${event.query}  -- params: ${event.params}`);
  });
}
