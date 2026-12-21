/**
 * 6.5 เติมช่องทางติดต่อ (Instagram / LINE / TikTok / YouTube) ลงแถวที่มีอยู่แล้ว
 * - ห้ามสร้างแถวใหม่ (ใช้ updateMany เท่านั้น)
 * - ห้ามแตะคอลัมน์อื่น (data มีเฉพาะ 4 ช่องทาง)
 * - รันซ้ำได้ (ค่าที่เขียนเป็นค่าเดียวกัน)
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';

type ContactRow = {
  tatPlaceId: string;
  instagram: string | null;
  line: string | null;
  tiktok: string | null;
  youtube: string | null;
};

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const file = new URL('./restaurants-contacts.json', import.meta.url);
const rows: ContactRow[] = JSON.parse(await readFile(file, 'utf8'));

try {
  const before = await prisma.restaurant.count();
  let updated = 0;

  for (const r of rows) {
    // เติมเฉพาะช่องที่มีค่า — ช่องที่เป็น null ในไฟล์ปล่อยให้คอลัมน์เดิมเป็น NULL ต่อไป
    const data = {
      ...(r.instagram ? { instagram: r.instagram } : {}),
      ...(r.line ? { line: r.line } : {}),
      ...(r.tiktok ? { tiktok: r.tiktok } : {}),
      ...(r.youtube ? { youtube: r.youtube } : {}),
    };
    if (Object.keys(data).length === 0) continue;
    const res = await prisma.restaurant.updateMany({ where: { tatPlaceId: r.tatPlaceId }, data });
    updated += res.count;
  }

  const after = await prisma.restaurant.count();
  const instagram = await prisma.restaurant.count({ where: { instagram: { not: null } } });
  const anyChannel = await prisma.restaurant.count({
    where: {
      OR: [
        { instagram: { not: null } },
        { line: { not: null } },
        { tiktok: { not: null } },
        { youtube: { not: null } },
      ],
    },
  });

  console.log('อัปเดตแล้ว', updated, 'ร้าน');
  console.log('แถวก่อน/หลัง', before, '/', after);
  console.log('มี Instagram', instagram, '· มีอย่างน้อยหนึ่งช่องทาง', anyChannel);
} finally {
  await prisma.$disconnect();
}
