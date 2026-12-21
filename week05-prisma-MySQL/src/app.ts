import { openapi } from '@elysiajs/openapi';
import { Elysia } from 'elysia';
import { z } from 'zod';
import { errorHandler } from './common/error-handler';
import { regionsRoutes } from './regions/regions';
import { provincesRoutes } from './provinces/provinces';
import { restaurantsRoutes } from './restaurants/restaurants.routes';

// ตั้งข้อความมาตรฐานของ Zod เป็นภาษาไทยก่อนรับคำขอ
z.config(z.locales.th());

export const createApp = () => {
  const v1 = new Elysia({ prefix: '/v1' })
    .use(restaurantsRoutes())
    .use(regionsRoutes())
    .use(provincesRoutes());

  return (
    new Elysia()
      // onError ต้องลงทะเบียนก่อน route ทั้งหมด จึงจะจับ error ของทุกเส้นทางได้
      .use(errorHandler)
      .use(
        openapi({
          path: '/openapi',
          documentation: {
            info: {
              title: 'Week 05 · Restaurants API (ElysiaJS + Prisma 7 + pgrust)',
              version: '1.0.0',
              description:
                'อ่านข้อมูลข้ามตารางด้วย Prisma include/select — เอกสารสร้างจาก Zod Schema เดียวกับที่ใช้ตรวจข้อมูลจริง',
            },
            tags: [{ name: 'restaurants', description: 'ร้านอาหาร' }],
          },
        }),
      )
      .get('/', () => 'Hello World!')
      .use(v1)
  );
};

export type App = ReturnType<typeof createApp>;
