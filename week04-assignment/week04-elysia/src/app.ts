import { openapi } from '@elysiajs/openapi';
import { Elysia } from 'elysia';
import { z } from 'zod';
import { bookingsRoutes } from './bookings/bookings.routes';
import { booksRoutes } from './books/books.routes';
import { errorHandler } from './common/error-handler';
import { equipmentsRoutes } from './equipments/equipments.routes';
import { menusRoutes } from './menus/menus.routes';

// ตั้งข้อความมาตรฐานของ Zod เป็นภาษาไทยก่อนรับคำขอ (ใบงานตอน 3.2)
// Elysia เรียก safeParse เอง แต่ locale เป็นค่าของ Zod จึงต้องตั้งที่จุดเริ่มต้นแบบเดียวกัน
z.config(z.locales.th());

/**
 * สร้างแอปใหม่ทุกครั้งที่เรียก (ใช้ทั้ง production และ test)
 * แต่ละ resource สร้าง Service ใหม่ => ข้อมูลในหน่วยความจำเริ่มจากชุดตั้งต้นเสมอ
 * ต่างจาก NestJS ที่ใช้ DI container แต่ให้ผลเรื่อง isolation เหมือนกัน
 */
export const createApp = () => {
  const v1 = new Elysia({ prefix: '/v1' })
    .use(booksRoutes())
    .use(equipmentsRoutes())
    .use(menusRoutes())
    .use(bookingsRoutes());

  return (
    new Elysia()
      // onError ต้องลงทะเบียนก่อน route ทั้งหมด จึงจะจับ error ของทุกเส้นทางได้
      .use(errorHandler)
      .use(
        openapi({
          path: '/openapi',
          documentation: {
            info: {
              title: 'Week 04 · Books API (ElysiaJS + MySQL)',
              version: '1.0.0',
              description:
                'API ตรวจสอบข้อมูลด้วย Zod ผ่าน Standard Schema ของ Elysia — ' +
                'เอกสารนี้สร้างจาก Schema เดียวกับที่ใช้ตรวจข้อมูลจริง',
            },
            tags: [
              { name: 'books', description: 'หนังสือ' },
              { name: 'equipments', description: 'อุปกรณ์' },
              { name: 'menus', description: 'เมนูอาหาร' },
              { name: 'bookings', description: 'การจองห้องประชุม' },
            ],
          },
        }),
      )

      // เส้นทางเดิมของใบงานที่ 2 (ไม่ผ่าน versioning)
      .get('/', () => 'Hello World!')
      .get('/demo/types/:id', ({ params, query, headers }) => ({
        id: params.id,
        idType: typeof params.id,
        page: query.page,
        pageType: typeof query.page,
        acceptLanguage: headers['accept-language'],
      }))

      .use(v1)
  );
};

// Type ของแอปสำหรับ Eden Treaty (ลูกค้า TypeScript ที่รู้ชนิดข้อมูลทุกเส้นทาง)
// ตัวอย่าง: import type { App } from '../src/app'
export type App = ReturnType<typeof createApp>;
