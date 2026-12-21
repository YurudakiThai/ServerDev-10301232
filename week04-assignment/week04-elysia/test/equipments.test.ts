import { beforeAll, describe, expect, it } from 'bun:test';
import { call, createTestApp, expectError, fieldErrors } from './helpers';

const valid = {
  name: 'GoPro Hero 12',
  type: 'camera',
  status: 'available',
  pricePerDay: 200,
  year: 2567,
};

describe('โจทย์ที่ 1 equipments (Zod)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('GET /v1/equipments → 200 data + meta ค่าเริ่มต้น', async () => {
    const res = await call(app, 'GET', '/v1/equipments');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(10);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 10,
      totalPages: 1,
    });
  });

  it('pagination page=2&limit=4 → รหัส 5–8', async () => {
    const res = await call(app, 'GET', '/v1/equipments?page=2&limit=4');
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.id)).toEqual([5, 6, 7, 8]);
  });

  it('กรอง type=laptop → 3 รายการ', async () => {
    const res = await call(app, 'GET', '/v1/equipments?type=laptop');
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.id)).toEqual([3, 4, 5]);
  });

  it('กรอง category=laptop (ชื่อตามใบงานตอน 6.1) ได้ผลเดียวกัน', async () => {
    const res = await call(app, 'GET', '/v1/equipments?category=laptop');
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.id)).toEqual([3, 4, 5]);
  });

  it('กรอง type=laptop&status=available → ต้องผ่านทั้งสองเงื่อนไข', async () => {
    const res = await call(
      app,
      'GET',
      '/v1/equipments?type=laptop&status=available',
    );
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.id)).toEqual([3]);
  });

  it.each([
    [
      '/v1/equipments?type=drone',
      'type',
      'type ต้องเป็นหนึ่งใน camera, laptop, sensor, projector',
    ],
    [
      '/v1/equipments?status=lost',
      'status',
      'status ต้องเป็นหนึ่งใน available, borrowed, repair',
    ],
    ['/v1/equipments?page=0', 'page', 'page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป'],
    ['/v1/equipments?limit=51', 'limit', 'limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50'],
    ['/v1/equipments?page=abc', 'page', 'page ต้องเป็นจำนวนเต็ม'],
    ['/v1/equipments/search', 'q', 'ต้องระบุคำค้น q ใน Query String'],
  ])('%s → 400', async (url, field, message) => {
    const res = await call(app, 'GET', url);
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('search ไม่แยกตัวพิมพ์ใหญ่เล็ก q=SENSOR → 3 รายการ', async () => {
    const res = await call(app, 'GET', '/v1/equipments/search?q=SENSOR');
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.id)).toEqual([6, 7, 8]);
  });

  it('GET /v1/equipments/3 → 200 / 99 → 404 / abc → 400', async () => {
    const ok = await call(app, 'GET', '/v1/equipments/3');
    expect(ok.status).toBe(200);
    expect(ok.body.name).toBe('MacBook Air M2');

    const nf = await call(app, 'GET', '/v1/equipments/99');
    expect(nf.status).toBe(404);
    expect(nf.body.message).toBe('ไม่พบอุปกรณ์รหัส 99');

    const bad = await call(app, 'GET', '/v1/equipments/abc');
    expect(bad.status).toBe(400);
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await call(app, 'POST', '/v1/equipments', { body: valid });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 11, ...valid });
  });

  it.each([
    [{ ...valid, name: '' }, 'name', 'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ'],
    [
      { ...valid, name: 'x'.repeat(121) },
      'name',
      'name ต้องเป็นข้อความความยาว 1 ถึง 120 อักขระ',
    ],
    [
      { ...valid, type: 'drone' },
      'type',
      'type ต้องเป็นหนึ่งใน camera, laptop, sensor, projector',
    ],
    [
      { ...valid, pricePerDay: 5001 },
      'pricePerDay',
      'pricePerDay ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5000',
    ],
    [
      { ...valid, pricePerDay: 99.5 },
      'pricePerDay',
      'pricePerDay ต้องเป็นจำนวนเต็ม',
    ],
    [
      { ...valid, pricePerDay: '200' },
      'pricePerDay',
      'pricePerDay ต้องเป็นตัวเลข',
    ],
    [
      { ...valid, year: 2549 },
      'year',
      'year ต้องเป็นจำนวนเต็มระหว่าง 2550 ถึง 2569',
    ],
  ])('POST ข้อมูลผิด %j → 400', async (body, field, message) => {
    const res = await call(app, 'POST', '/v1/equipments', { body });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('POST status=repair แต่ pricePerDay=200 → 400 (กฎข้ามเขตข้อมูล)', async () => {
    const res = await call(app, 'POST', '/v1/equipments', {
      body: { ...valid, status: 'repair' },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).pricePerDay).toBe(
      'อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0',
    );
  });

  it('POST status=repair และ pricePerDay=0 → 201 ได้รหัส 12', async () => {
    const res = await call(app, 'POST', '/v1/equipments', {
      body: { ...valid, status: 'repair', pricePerDay: 0 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(12);
  });

  it('POST แอบส่ง id มาเอง → 201 id ถูกตัดทิ้ง ได้รหัส 13', async () => {
    const res = await call(app, 'POST', '/v1/equipments', {
      body: { ...valid, id: 1 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(13);
  });

  it('PATCH /v1/equipments/1 → 200 แก้เฉพาะ status', async () => {
    const res = await call(app, 'PATCH', '/v1/equipments/1', {
      body: { status: 'borrowed' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: 1,
      name: 'Canon EOS R50',
      type: 'camera',
      status: 'borrowed',
      pricePerDay: 300,
      year: 2566,
    });
  });

  it('PATCH body ว่าง → 400 / ส่ง id → 400 / ผิดกฎข้ามเขต → 400', async () => {
    const empty = await call(app, 'PATCH', '/v1/equipments/1', { body: {} });
    expect(empty.status).toBe(400);
    expectError(empty.body, 400);
    expect(empty.body.errors).toHaveLength(1);

    const withId = await call(app, 'PATCH', '/v1/equipments/1', {
      body: { id: 1 },
    });
    expect(withId.status).toBe(400);
    expect(withId.body.errors).toHaveLength(2);

    const cross = await call(app, 'PATCH', '/v1/equipments/1', {
      body: { status: 'repair', pricePerDay: 300 },
    });
    expect(cross.status).toBe(400);
    expect(fieldErrors(cross.body).pricePerDay).toBe(
      'อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0',
    );
  });

  it('PATCH รหัสไม่มี → 404', async () => {
    const res = await call(app, 'PATCH', '/v1/equipments/99', {
      body: { status: 'repair' },
    });
    expect(res.status).toBe(404);
  });

  it('DELETE /v1/equipments/11 → 204 แล้วลบซ้ำได้ 404', async () => {
    const res = await call(app, 'DELETE', '/v1/equipments/11');
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    const again = await call(app, 'DELETE', '/v1/equipments/11');
    expect(again.status).toBe(404);
  });

  it('ไม่มี /v1 → 404', async () => {
    const res = await call(app, 'GET', '/equipments');
    expect(res.status).toBe(404);
  });
});
