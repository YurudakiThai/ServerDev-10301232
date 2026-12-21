import { beforeAll, describe, expect, it } from 'bun:test';
import { call, createTestApp, expectError, fieldErrors } from './helpers';

// ผลที่ต้องได้ตามตารางใบงานตอน 5.3 (ทดสอบตามลำดับ เพราะ POST → PATCH → DELETE ต่อกัน)
describe('ตัวอย่างรวม books (ใบงานตอน 5.3)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('GET /v1/books?page=1&limit=3 → 200 รหัส 1–3 และ meta ถูกต้อง', async () => {
    const res = await call(app, 'GET', '/v1/books?page=1&limit=3');
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2, 3]);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 3,
      total: 10,
      totalPages: 4,
    });
  });

  it('ไม่ส่ง page/limit ใช้ค่าเริ่มต้น 1 และ 10 (z.coerce + .default)', async () => {
    const res = await call(app, 'GET', '/v1/books');
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 10,
      totalPages: 1,
    });
  });

  it('GET /v1/books?page=0 → 400 errors ระบุ field: page', async () => {
    const res = await call(app, 'GET', '/v1/books?page=0');
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).page).toBe('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  });

  it('GET /v1/books?limit=100 → 400 errors ระบุ field: limit', async () => {
    const res = await call(app, 'GET', '/v1/books?limit=100');
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).limit).toBe(
      'limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50',
    );
  });

  it('GET /v1/books?category=unknown → 400 errors ระบุ field: category', async () => {
    const res = await call(app, 'GET', '/v1/books?category=unknown');
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).category).toContain('category');
  });

  it('GET /v1/books/search?q= → 400 เพราะหลัง trim() เป็นค่าว่าง', async () => {
    const res = await call(app, 'GET', '/v1/books/search', {
      query: { q: '   ' },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).q).toBe('ต้องระบุคำค้น q ใน Query String');
  });

  it('GET /v1/books/search (ไม่ส่ง q) → 400', async () => {
    const res = await call(app, 'GET', '/v1/books/search');
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).q).toBe('ต้องระบุคำค้น q ใน Query String');
  });

  it('POST ไม่ส่ง title และ price ติดลบ → 400 errors 2 รายการ', async () => {
    const res = await call(app, 'POST', '/v1/books', {
      body: {
        author: 'ผู้ทดสอบ',
        category: 'programming',
        price: -5,
        year: 2567,
      },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    // title ไม่ได้ส่งมา → ข้อความมาตรฐานภาษาไทย / price ผิดกฎ → ข้อความที่กำหนดเอง
    expect(fieldErrors(res.body).title).toBe(
      'ประเภทข้อมูลไม่ถูกต้อง: ควรเป็น string แต่ได้รับ undefined',
    );
    expect(fieldErrors(res.body).price).toBe('ราคาต้องไม่ติดลบ');
    expect(res.body.errors).toHaveLength(2);
  });

  it('POST แอบส่ง id: 1 → 201 id ถูกตัดทิ้ง หนังสือได้รหัส 11 (Mass Assignment)', async () => {
    const res = await call(app, 'POST', '/v1/books', {
      body: {
        id: 1,
        title: 'หนังสือแทรกแซงรหัส',
        author: 'ผู้ทดสอบ',
        category: 'programming',
        price: 300,
        year: 2567,
      },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(11);
    expect(res.body).not.toHaveProperty('id', 1);
    // หนังสือเล่มที่ 1 เดิมยังอยู่ครบ ไม่ถูกเขียนทับ
    const one = await call(app, 'GET', '/v1/books/1');
    expect(one.status).toBe(200);
  });

  it('PATCH /v1/books/3 ด้วย {} → 400 ต้องระบุข้อมูลอย่างน้อย 1 เขตข้อมูล', async () => {
    const res = await call(app, 'PATCH', '/v1/books/3', { body: {} });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(res.body.errors.map((e: any) => e.message)).toContain(
      'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
    );
  });

  it('PATCH /v1/books/3 ด้วย { id: 99 } → 400 errors 2 รายการ', async () => {
    const res = await call(app, 'PATCH', '/v1/books/3', {
      body: { id: 99 },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    const messages = res.body.errors.map((e: any) => e.message);
    expect(messages).toHaveLength(2);
    expect(messages.join(' ')).toContain('พบคีย์ที่ไม่รู้จัก: "id"');
    expect(messages.join(' ')).toContain(
      'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
    );
  });

  it('PATCH /v1/books/3 → 200 ราคาเปลี่ยน เขตอื่นคงเดิม', async () => {
    const res = await call(app, 'PATCH', '/v1/books/3', {
      body: { price: 350 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 3,
      price: 350,
      title: 'โครงสร้างข้อมูลและอัลกอริทึม',
      year: 2564,
    });
  });

  it('GET /v1/books/abc → 400 จาก params schema (ไม่มีอาเรย์ errors)', async () => {
    const res = await call(app, 'GET', '/v1/books/abc');
    expect(res.status).toBe(400);
    expect(typeof res.body.message).toBe('string');
    expect(res.body.errors).toBeUndefined();
  });

  it('GET /v1/books/99 → 404 ผ่านการตรวจแล้วแต่ Service หาไม่พบ', async () => {
    const res = await call(app, 'GET', '/v1/books/99');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('ไม่พบหนังสือรหัส 99');
  });

  it('DELETE /v1/books/11 → 204 แล้วอ่านซ้ำได้ 404', async () => {
    const res = await call(app, 'DELETE', '/v1/books/11');
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    const again = await call(app, 'GET', '/v1/books/11');
    expect(again.status).toBe(404);
  });

  it('GET /books/3 (ไม่ระบุเวอร์ชัน) → 404', async () => {
    const res = await call(app, 'GET', '/books/3');
    expect(res.status).toBe(404);
  });
});
