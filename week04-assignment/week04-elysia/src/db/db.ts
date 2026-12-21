import { SQL } from 'bun';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');

// pool เดียวทั้งโปรเซส (เทียบ PrismaService) ห้าม new SQL ที่อื่น ไม่งั้นการเชื่อมต่องอกตามจำนวนไฟล์
export const sql = new SQL(url);
