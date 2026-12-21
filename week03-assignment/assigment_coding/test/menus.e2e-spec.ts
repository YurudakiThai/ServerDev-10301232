import { INestApplication } from '@nestjs/common';
import { api, createApp, expectError, fieldErrors } from './setup-app.js';

const valid = {
  name: 'ข้าวไข่เจียว',
  shop: 'ร้านป้าแดง',
  category: 'rice',
  price: 40,
  spicyLevel: 0,
};

describe('โจทย์ที่ 2 menus (Zod)', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createApp()));
  afterAll(() => app.close());

  it('GET /v1/menus?limit=3 → 200 data 3 รายการ totalPages 4', async () => {
    const res = await api(app).get('/v1/menus?limit=3').expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 2, 3]);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 3,
      total: 10,
      totalPages: 4,
    });
  });

  it('กรอง category=drink → รหัส 7, 8', async () => {
    const res = await api(app).get('/v1/menus?category=drink').expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([7, 8]);
  });

  it('กรอง shop=ร้านป้าแดง → รหัส 1, 3', async () => {
    const res = await api(app)
      .get('/v1/menus')
      .query({ shop: 'ร้านป้าแดง' })
      .expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 3]);
  });

  it('กรอง maxPrice=50 → ราคาไม่เกิน 50 (รหัส 1, 2, 4, 7, 8, 9)', async () => {
    const res = await api(app).get('/v1/menus?maxPrice=50').expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 2, 4, 7, 8, 9]);
  });

  it('?maxPrice= (ค่าว่าง) ไม่กลายเป็น 0 → 200 และไม่กรอง', async () => {
    const res = await api(app).get('/v1/menus?maxPrice=').expect(200);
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
    const res = await api(app).get(url).expect(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('search q=coffee → รหัส 7, 8', async () => {
    const res = await api(app).get('/v1/menus/search?q=coffee').expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([7, 8]);
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await api(app).post('/v1/menus').send(valid).expect(201);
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
    const res = await api(app).post('/v1/menus').send(body).expect(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('POST category=drink แต่ spicyLevel=3 → 400 (กฎข้ามเขตข้อมูล)', async () => {
    const res = await api(app)
      .post('/v1/menus')
      .send({ ...valid, category: 'drink', spicyLevel: 3 })
      .expect(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).spicyLevel).toBe(
      'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
    );
  });

  it('POST category=dessert spicyLevel=0 → 201 ได้รหัส 12', async () => {
    const res = await api(app)
      .post('/v1/menus')
      .send({ ...valid, category: 'dessert', spicyLevel: 0 })
      .expect(201);
    expect(res.body.id).toBe(12);
  });

  it('POST แอบส่ง id มาเอง → 201 id ถูกตัดทิ้ง ได้รหัส 13', async () => {
    const res = await api(app)
      .post('/v1/menus')
      .send({ ...valid, id: 1 })
      .expect(201);
    expect(res.body.id).toBe(13);
  });

  it('PATCH /v1/menus/1 → 200 แก้ราคา', async () => {
    const res = await api(app)
      .patch('/v1/menus/1')
      .send({ price: 55 })
      .expect(200);
    expect(res.body).toMatchObject({ id: 1, price: 55, category: 'rice' });
  });

  it('PATCH body ว่าง → 400 / ผิดกฎข้ามเขต → 400 / ส่ง id → 400', async () => {
    const empty = await api(app).patch('/v1/menus/1').send({}).expect(400);
    expect(empty.body.errors).toHaveLength(1);

    const cross = await api(app)
      .patch('/v1/menus/1')
      .send({ category: 'drink', spicyLevel: 2 })
      .expect(400);
    expect(fieldErrors(cross.body).spicyLevel).toBe(
      'เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0',
    );

    const withId = await api(app)
      .patch('/v1/menus/1')
      .send({ id: 1 })
      .expect(400);
    expect(withId.body.errors).toHaveLength(2);
  });

  it('GET /v1/menus/99 → 404', async () => {
    const res = await api(app).get('/v1/menus/99').expect(404);
    expect(res.body.message).toBe('ไม่พบเมนูรหัส 99');
  });

  it('DELETE /v1/menus/11 → 204 แล้วลบซ้ำได้ 404', async () => {
    await api(app).delete('/v1/menus/11').expect(204);
    await api(app).delete('/v1/menus/11').expect(404);
  });
});
