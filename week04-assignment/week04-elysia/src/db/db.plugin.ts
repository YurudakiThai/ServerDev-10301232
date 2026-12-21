import { Elysia } from 'elysia';
import { sql } from './db';

// เทียบ PrismaModule: name ทำให้ Elysia ลงทะเบียนครั้งเดียวแม้หลาย route จะ .use ซ้ำ
// decorate = "exports" ของให้ route ที่ .use(dbPlugin) ใช้ได้
export const dbPlugin = new Elysia({ name: 'db' })
  .decorate('db', sql)
  .onStop(() => sql.close()); // เทียบ onModuleDestroy
