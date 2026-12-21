import { treaty } from '@elysiajs/eden';
import { beforeAll, describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { resetBooks } from './helpers';

// Eden Treaty = ลูกค้า TypeScript ที่อ่าน Type จาก App โดยตรง
// ไม่ต้องเขียน Interface ของ API ซ้ำ และไม่ต้องสร้าง OpenAPI client
// (เป็นความสามารถที่ NestJS ต้องใช้เครื่องมือภายนอกช่วย)
describe('Eden Treaty (end-to-end type safety)', () => {
  beforeAll(resetBooks);
  it('เรียก GET /v1/books ผ่าน client แบบมีชนิดข้อมูล', async () => {
    const app = createApp();
    const api = treaty(app);

    const { data, error, status } = await api.v1.books.get({
      query: { page: 1, limit: 3 },
    });

    expect(error).toBeNull();
    expect(status).toBe(200);
    expect(data?.data.map((b) => b.id)).toEqual([1, 2, 3]);
    expect(data?.meta.totalPages).toBe(4);
  });

  it('POST ผ่าน client → ได้หนังสือรหัส 11 และชนิดตรงกับ Schema', async () => {
    const app = createApp();
    const api = treaty(app);

    const { data, error } = await api.v1.books.post({
      title: 'Eden Treaty',
      author: 'ผู้ทดสอบ',
      category: 'programming',
      price: 250,
      year: 2567,
    });

    expect(error).toBeNull();
    expect(data?.id).toBe(11);
    expect(data?.title).toBe('Eden Treaty');
  });

  it('ข้อมูลผิด → client ได้ error 400 พร้อม errors[] (ไม่ throw)', async () => {
    const app = createApp();
    const api = treaty(app);

    const { data, error, status } = await api.v1.books.get({
      query: { page: 0, limit: 10 },
    });

    expect(data).toBeNull();
    expect(status).toBe(400);
    expect(error?.value).toMatchObject({
      statusCode: 400,
      message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
    });
  });
});
