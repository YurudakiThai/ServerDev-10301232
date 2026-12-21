import { describe, expect, it } from 'bun:test';
import { call, createTestApp } from './helpers';

describe('แอปและเอกสาร OpenAPI', () => {
  it('GET / → 200 Hello World! (เส้นทางเดิมของใบงานที่ 2)', async () => {
    const app = createTestApp();
    const res = await call(app, 'GET', '/');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Hello World!');
  });

  it('GET /demo/types/42?page=5 → ค่าจาก params/query เป็นข้อความเสมอ', async () => {
    const app = createTestApp();
    const res = await call(app, 'GET', '/demo/types/42?page=5', {
      headers: { 'accept-language': 'th-TH' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: '42',
      idType: 'string',
      page: '5',
      pageType: 'string',
      acceptLanguage: 'th-TH',
    });
  });

  it('GET /openapi/json → มีครบทั้ง 24 เส้นทาง และ Schema มาจาก Zod', async () => {
    const app = createTestApp();
    const res = await call(app, 'GET', '/openapi/json');
    expect(res.status).toBe(200);

    const paths = Object.keys(res.body.paths);
    for (const resource of ['books', 'equipments', 'menus', 'bookings']) {
      expect(paths).toContain(`/v1/${resource}`);
      expect(paths).toContain(`/v1/${resource}/search`);
      expect(paths).toContain(`/v1/${resource}/{id}`);
    }

    // body ของ POST ถูกแปลงจาก Zod เป็น JSON Schema ให้เอกสารอัตโนมัติ
    const postBook = res.body.paths['/v1/books'].post;
    const schema = postBook.requestBody.content['application/json'].schema;
    expect(schema.properties.title.type).toBe('string');
    expect(schema.required).toContain('title');
    expect(schema.properties.id).toBeUndefined();
  });

  it('createApp() สองครั้งแยกข้อมูลกัน (in-memory isolation)', async () => {
    const appA = createTestApp();
    const appB = createTestApp();

    const created = await call(appB, 'POST', '/v1/books', {
      body: {
        title: 'หนังสือของแอป B',
        author: 'ผู้ทดสอบ',
        category: 'programming',
        price: 100,
        year: 2567,
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.id).toBe(11);

    // แอป A ต้องไม่เห็นข้อมูลของแอป B
    const inA = await call(appA, 'GET', '/v1/books/11');
    expect(inA.status).toBe(404);

    // และ POST ในแอป B ครั้งถัดไปยังได้รหัส 12 ไม่ใช่ 12 ของแอป A
    const second = await call(appB, 'POST', '/v1/books', {
      body: {
        title: 'หนังสือเล่มที่สอง',
        author: 'ผู้ทดสอบ',
        category: 'programming',
        price: 100,
        year: 2567,
      },
    });
    expect(second.body.id).toBe(12);
  });
});
