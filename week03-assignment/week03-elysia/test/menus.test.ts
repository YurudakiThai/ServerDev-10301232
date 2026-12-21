import { beforeAll, describe, expect, it } from 'bun:test';
import { call, createTestApp, expectError, fieldErrors } from './helpers';

const valid = {
  name: 'ข้าวไข่เจียว',
  shop: 'ร้านป้าแดง',
  category: 'rice',
  price: 40,
  spicyLevel: 0,
};

describe('โจทย์ที่ 2 menus (Zod)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('GET /v1/menus?limit=3 → 200 data 3 รายการ totalPages 4', async () => {
    const res = await call(app, 'GET', '/v1/menus?limit=3');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 2, 3]);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 3,
      total: 10,
      totalPages: 4,
    });
  });

  it('กรอง category=drink → รหัส 7, 8', async () => {
    const res = await call(app, 'GET', '/v1/menus?category=drink');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([7, 8]);
  });

  it('กรอง shop=ร้านป้าแดง → รหัส 1, 3', async () => {
    const res = await call(app, 'GET', '/v1/menus', {
      query: { shop: 'ร้านป้าแดง' },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 3]);
  });

  it('กรอง maxPrice=50 → ราคาไม่เกิน 50 (รหัส 1, 2, 4, 7, 8, 9)', async () => {
    const res = await call(app, 'GET', '/v1/menus?maxPrice=50');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 2, 4, 7, 8, 9]);
  });

  it('?maxPrice= (ค่าว่าง) ไม่กลายเป็น 0 → 200 และไม่กรอง', async () => {
    const res = await call(app, 'GET', '/v1/menus?maxPrice=');
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(10);
  });

  it.each([
    [
      '/v1/menus?category=pizza',
      'category',
      'category ต้องเป็นหนึ่งใน rice, noodle, drink, dessert',
    ],
    ['/v1/menus?maxPrice=-1', 'maxPrice', 'maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป'],
    ['/v1/menus?page=0', 'page', 'page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป'],
    ['/v1/menus/search', 'q', 'ต้องระบุคำค้น q ใน Query String'],
  ])('%s → 400', async (url, field, message) => {
    const res = await call(app, 'GET', url);
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('search q=coffee → รหัส 7, 8', async () => {
    const res = await call(app, 'GET', '/v1/menus/search?q=coffee');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([7, 8]);
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await call(app, 'POST', '/v1/menus', { body: valid });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 11, ...valid });
  });

  it.each([
    [
      { ...valid, category: 'pizza' },
      'category',
      'category ต้องเป็นหนึ่งใน rice, noodle, drink, dessert',
    ],
    [{ ...valid, price: 5 }, 'price', 'price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500'],
    [
      { ...valid, spicyLevel: 6 },
      'spicyLevel',
      'spicyLevel ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5',
    ],
    [{ ...valid, shop: '' }, 'shop', 'shop ต้องเป็นข้อความความยาว 1 ถึง 60 อักขระ'],
  ])('POST ข้อมูลผิด %j → 400', async (body, field, message) => {
    const res = await call(app, 'POST', '/v1/menus', { body });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('POST category=drink แต่ spicyLevel=3 → 400 (กฎข้ามเขตข้อมูล)', async () => {
    const res = await call(app, 'POST', '/v1/menus', {
      body: { ...valid, category: 'drink', spicyLevel: 3 },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).spicyLevel).toBe(
      'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
    );
  });

  it('POST category=dessert spicyLevel=0 → 201 ได้รหัส 12', async () => {
    const res = await call(app, 'POST', '/v1/menus', {
      body: { ...valid, category: 'dessert', spicyLevel: 0 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(12);
  });

  it('POST แอบส่ง id มาเอง → 201 id ถูกตัดทิ้ง ได้รหัส 13', async () => {
    const res = await call(app, 'POST', '/v1/menus', {
      body: { ...valid, id: 1 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(13);
  });

  it('PATCH /v1/menus/1 → 200 แก้ราคา', async () => {
    const res = await call(app, 'PATCH', '/v1/menus/1', {
      body: { price: 55 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, price: 55, category: 'rice' });
  });

  it('PATCH body ว่าง → 400 / ผิดกฎข้ามเขต → 400 / ส่ง id → 400', async () => {
    const empty = await call(app, 'PATCH', '/v1/menus/1', { body: {} });
    expect(empty.status).toBe(400);
    expect(empty.body.errors).toHaveLength(1);

    const cross = await call(app, 'PATCH', '/v1/menus/1', {
      body: { category: 'drink', spicyLevel: 2 },
    });
    expect(cross.status).toBe(400);
    expect(fieldErrors(cross.body).spicyLevel).toBe(
      'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
    );

    const withId = await call(app, 'PATCH', '/v1/menus/1', {
      body: { id: 1 },
    });
    expect(withId.status).toBe(400);
    expect(withId.body.errors).toHaveLength(2);
  });

  it('GET /v1/menus/99 → 404', async () => {
    const res = await call(app, 'GET', '/v1/menus/99');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('ไม่พบเมนูรหัส 99');
  });

  it('DELETE /v1/menus/11 → 204 แล้วลบซ้ำได้ 404', async () => {
    const res = await call(app, 'DELETE', '/v1/menus/11');
    expect(res.status).toBe(204);
    const again = await call(app, 'DELETE', '/v1/menus/11');
    expect(again.status).toBe(404);
  });
});
