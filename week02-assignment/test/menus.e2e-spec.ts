import { INestApplication } from '@nestjs/common';
import { api, createApp, expectError } from './setup-app.js';

const valid = {
  name: 'ข้าวไข่เจียว',
  shop: 'ร้านป้าแดง',
  category: 'rice',
  price: 40,
  spicyLevel: 0,
};

describe('โจทย์ที่ 2 menus', () => {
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

  it('กรอง shop=ร้านป้าแดง → รหัส 1, 3', async () => {
    const res = await api(app)
      .get('/v1/menus')
      .query({ shop: 'ร้านป้าแดง' })
      .expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1, 3]);
  });

  it('กรอง maxPrice=45 → ราคาไม่เกิน 45', async () => {
    const res = await api(app).get('/v1/menus?maxPrice=45').expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([2, 7, 8, 9]);
  });

  it('กรอง shop + maxPrice พร้อมกัน → ต้องผ่านทั้งสองเงื่อนไข', async () => {
    const res = await api(app)
      .get('/v1/menus')
      .query({ shop: 'ร้านป้าแดง', maxPrice: 50 })
      .expect(200);
    expect(res.body.data.map((m: any) => m.id)).toEqual([1]);
  });

  it('maxPrice=0 ถูกต้อง แต่ไม่มีเมนูไหนผ่าน', async () => {
    const res = await api(app).get('/v1/menus?maxPrice=0').expect(200);
    expect(res.body.meta.total).toBe(0);
  });

  it.each([
    '/v1/menus?maxPrice=-1',
    '/v1/menus?maxPrice=abc',
    '/v1/menus?maxPrice=12.5',
    '/v1/menus?maxPrice=',
  ])('%s → 400', async (url) => {
    const res = await api(app).get(url).expect(400);
    expectError(res.body, 400);
    expect(res.body.message).toBe('maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
  });

  it('search ค้นทั้งชื่ออาหารและชื่อร้าน ไม่แยกตัวพิมพ์', async () => {
    const byShop = await api(app).get('/v1/menus/search?q=coffee').expect(200);
    expect(byShop.body.data.map((m: any) => m.id)).toEqual([7, 8]);
    const byName = await api(app)
      .get('/v1/menus/search?q=AMERICANO')
      .expect(200);
    expect(byName.body.data.map((m: any) => m.id)).toEqual([8]);
    await api(app).get('/v1/menus/search?q=').expect(400);
  });

  it('GET รายตัว 200 / 404 / 400', async () => {
    expect((await api(app).get('/v1/menus/2').expect(200)).body.name).toBe(
      'ข้าวมันไก่',
    );
    expect((await api(app).get('/v1/menus/99').expect(404)).body.message).toBe(
      'ไม่พบเมนูรหัส 99',
    );
    await api(app).get('/v1/menus/abc').expect(400);
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await api(app).post('/v1/menus').send(valid).expect(201);
    expect(res.body).toEqual({ id: 11, ...valid });
  });

  it.each([
    [
      { ...valid, shop: 'x'.repeat(61) },
      'shop ต้องเป็นข้อความความยาว 1 ถึง 60 อักขระ',
    ],
    [
      { ...valid, category: 'pizza' },
      'category ต้องเป็นหนึ่งใน rice, noodle, drink, dessert',
    ],
    [{ ...valid, price: 9 }, 'price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500'],
    [{ ...valid, price: 501 }, 'price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500'],
    [{ ...valid, spicyLevel: 6 }, 'spicyLevel ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5'],
  ])('POST ข้อมูลผิด %j → 400', async (body, message) => {
    const res = await api(app).post('/v1/menus').send(body).expect(400);
    expect(res.body.message).toBe(message);
  });

  it('PATCH /v1/menus/4 → 200 แก้ spicyLevel เขตอื่นคงเดิม', async () => {
    const res = await api(app)
      .patch('/v1/menus/4')
      .send({ spicyLevel: 5 })
      .expect(200);
    expect(res.body).toMatchObject({
      id: 4,
      spicyLevel: 5,
      price: 50,
      shop: 'ร้านลุงชัย',
    });
  });

  it('DELETE /v1/menus/11 → 204', async () => {
    await api(app).delete('/v1/menus/11').expect(204);
    await api(app).get('/v1/menus/11').expect(404);
  });
});
