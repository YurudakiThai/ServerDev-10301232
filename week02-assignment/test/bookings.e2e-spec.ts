import { INestApplication } from '@nestjs/common';
import { api, createApp, expectError } from './setup-app.js';

const valid = {
  room: 'R302',
  bookedBy: 'Napat Chaiyo',
  date: '2026-12-11',
  startHour: 13,
  hours: 2,
};

describe('โจทย์ที่ 3 bookings', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createApp()));
  afterAll(() => app.close());

  it('GET /v1/bookings → 200 data + meta', async () => {
    const res = await api(app).get('/v1/bookings?page=3&limit=4').expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([9, 10]);
    expect(res.body.meta).toEqual({
      page: 3,
      limit: 4,
      total: 10,
      totalPages: 3,
    });
  });

  it('กรอง room=R301 → รหัส 1, 2, 8', async () => {
    const res = await api(app).get('/v1/bookings?room=R301').expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2, 8]);
  });

  it('กรอง room + date พร้อมกัน → ต้องผ่านทั้งสองเงื่อนไข', async () => {
    const res = await api(app)
      .get('/v1/bookings?room=R301&date=2026-12-07')
      .expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2]);
  });

  it.each([
    ['/v1/bookings?date=07-12-2026', 'date ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    ['/v1/bookings?date=2026-13-01', 'date ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    ['/v1/bookings?date=2026-02-30', 'date ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    ['/v1/bookings?room=R999', 'room ต้องเป็นหนึ่งใน R301, R302, R401, R402'],
  ])('%s → 400', async (url, message) => {
    const res = await api(app).get(url).expect(400);
    expectError(res.body, 400);
    expect(res.body.message).toBe(message);
  });

  it('search ค้นจากชื่อผู้จอง ไม่แยกตัวพิมพ์', async () => {
    const res = await api(app).get('/v1/bookings/search?q=somchai').expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 5]);
    await api(app).get('/v1/bookings/search').expect(400);
  });

  it('GET รายตัว 200 / 404 / 400', async () => {
    expect((await api(app).get('/v1/bookings/4').expect(200)).body.room).toBe(
      'R401',
    );
    expect(
      (await api(app).get('/v1/bookings/99').expect(404)).body.message,
    ).toBe('ไม่พบการจองรหัส 99');
    await api(app).get('/v1/bookings/abc').expect(400);
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await api(app).post('/v1/bookings').send(valid).expect(201);
    expect(res.body).toEqual({ id: 11, ...valid });
  });

  it.each([
    [{ ...valid, startHour: 7 }, 'startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18'],
    [{ ...valid, startHour: 19 }, 'startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18'],
    [{ ...valid, date: '2026/12/11' }, 'date ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    [{ ...valid, hours: 5 }, 'hours ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 4'],
    [{ ...valid, room: 'R101' }, 'room ต้องเป็นหนึ่งใน R301, R302, R401, R402'],
    [
      { ...valid, bookedBy: '   ' },
      'bookedBy ต้องเป็นข้อความความยาว 1 ถึง 80 อักขระ',
    ],
  ])('POST ข้อมูลผิด %j → 400', async (body, message) => {
    const res = await api(app).post('/v1/bookings').send(body).expect(400);
    expect(res.body.message).toBe(message);
  });

  it('PATCH /v1/bookings/3 → 200 เลื่อนเวลา / startHour ผิด → 400', async () => {
    const res = await api(app)
      .patch('/v1/bookings/3')
      .send({ startHour: 14 })
      .expect(200);
    expect(res.body).toMatchObject({
      id: 3,
      startHour: 14,
      room: 'R302',
      hours: 1,
    });
    await api(app).patch('/v1/bookings/3').send({ startHour: 20 }).expect(400);
  });

  it('DELETE /v1/bookings/11 → 204', async () => {
    await api(app).delete('/v1/bookings/11').expect(204);
    await api(app).get('/v1/bookings/11').expect(404);
  });
});
