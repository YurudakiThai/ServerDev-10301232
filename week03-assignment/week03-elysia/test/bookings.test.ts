import { beforeAll, describe, expect, it } from 'bun:test';
import { call, createTestApp, expectError, fieldErrors } from './helpers';

const valid = {
  room: 'R302',
  bookedBy: 'Napat Chaiyo',
  date: '2026-12-11',
  startHour: 13,
  hours: 2,
};

describe('โจทย์ที่ 3 bookings (Zod)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('GET /v1/bookings → 200 data + meta ค่าเริ่มต้น', async () => {
    const res = await call(app, 'GET', '/v1/bookings');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(10);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 10,
      totalPages: 1,
    });
  });

  it('กรอง room=R301 → รหัส 1, 2, 8', async () => {
    const res = await call(app, 'GET', '/v1/bookings?room=R301');
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2, 8]);
  });

  it('กรอง date=2026-12-07 → รหัส 1, 2, 3', async () => {
    const res = await call(app, 'GET', '/v1/bookings?date=2026-12-07');
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2, 3]);
  });

  it('search q=somchai → รหัส 1, 5', async () => {
    const res = await call(app, 'GET', '/v1/bookings/search?q=somchai');
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 5]);
  });

  it.each([
    [
      '/v1/bookings?room=R999',
      'room',
      'room ต้องเป็นหนึ่งใน R301, R302, R401, R402',
    ],
    ['/v1/bookings?date=07-12-2026', 'date', 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    ['/v1/bookings?date=2026-02-31', 'date', 'ไม่มีวันที่นี้อยู่จริงในปฏิทิน'],
    ['/v1/bookings?page=0', 'page', 'page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป'],
    ['/v1/bookings/search', 'q', 'ต้องระบุคำค้น q ใน Query String'],
  ])('%s → 400', async (url, field, message) => {
    const res = await call(app, 'GET', url);
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('GET /v1/bookings/4 → 200 / 99 → 404', async () => {
    const ok = await call(app, 'GET', '/v1/bookings/4');
    expect(ok.status).toBe(200);
    expect(ok.body.room).toBe('R401');

    const nf = await call(app, 'GET', '/v1/bookings/99');
    expect(nf.status).toBe(404);
    expect(nf.body.message).toBe('ไม่พบการจองรหัส 99');
  });

  it('POST → 201 ได้รหัส 11', async () => {
    const res = await call(app, 'POST', '/v1/bookings', { body: valid });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 11, ...valid });
  });

  it.each([
    [{ ...valid, date: '2026-02-31' }, 'date', 'ไม่มีวันที่นี้อยู่จริงในปฏิทิน'],
    [{ ...valid, date: '26-1-1' }, 'date', 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD'],
    [
      { ...valid, startHour: 19 },
      'startHour',
      'startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18',
    ],
    [{ ...valid, hours: 0 }, 'hours', 'hours ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 4'],
    [
      { ...valid, room: 'R999' },
      'room',
      'room ต้องเป็นหนึ่งใน R301, R302, R401, R402',
    ],
    [
      { ...valid, bookedBy: '   ' },
      'bookedBy',
      'bookedBy ต้องเป็นข้อความความยาว 1 ถึง 80 อักขระ',
    ],
  ])('POST ข้อมูลผิด %j → 400', async (body, field, message) => {
    const res = await call(app, 'POST', '/v1/bookings', { body });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body)[field]).toBe(message);
  });

  it('POST startHour=18 hours=3 → 400 (18+3 เกิน 20)', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, startHour: 18, hours: 3 },
    });
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).hours).toBe(
      'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
    );
  });

  it('POST startHour=18 hours=2 → 201 (สิ้นสุด 20 พอดี)', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, startHour: 18, hours: 2 },
    });
    expect(res.status).toBe(201);
  });

  it('POST แอบส่ง id มาเอง → 201 id ถูกตัดทิ้ง', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, id: 1 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(13);
  });

  it('PATCH /v1/bookings/3 → 200 แก้ startHour เดียว', async () => {
    const res = await call(app, 'PATCH', '/v1/bookings/3', {
      body: { startHour: 14 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 3, startHour: 14, hours: 1 });
  });

  it('PATCH body ว่าง → 400 / 18+3 → 400 / ส่ง id → 400', async () => {
    const empty = await call(app, 'PATCH', '/v1/bookings/3', { body: {} });
    expect(empty.status).toBe(400);
    expect(empty.body.errors).toHaveLength(1);

    const cross = await call(app, 'PATCH', '/v1/bookings/3', {
      body: { startHour: 18, hours: 3 },
    });
    expect(cross.status).toBe(400);
    expect(fieldErrors(cross.body).hours).toBe(
      'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
    );

    const withId = await call(app, 'PATCH', '/v1/bookings/3', {
      body: { id: 3 },
    });
    expect(withId.status).toBe(400);
    expect(withId.body.errors).toHaveLength(2);
  });

  it('PATCH รหัสไม่มี → 404', async () => {
    const res = await call(app, 'PATCH', '/v1/bookings/99', {
      body: { startHour: 9 },
    });
    expect(res.status).toBe(404);
  });

  it('DELETE /v1/bookings/11 → 204 แล้วลบซ้ำได้ 404', async () => {
    const res = await call(app, 'DELETE', '/v1/bookings/11');
    expect(res.status).toBe(204);
    const again = await call(app, 'DELETE', '/v1/bookings/11');
    expect(again.status).toBe(404);
  });

  it('GET /v1/bookings/abc → 400 จาก params schema', async () => {
    const res = await call(app, 'GET', '/v1/bookings/abc');
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeUndefined();
  });
});
