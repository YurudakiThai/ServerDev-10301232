import { beforeAll, describe, expect, it } from 'bun:test';
import {
  call,
  createTestApp,
  expectError,
  fieldErrors,
  resetBookings,
} from './helpers';

const valid = {
  room: 'R302',
  bookedBy: 'Napat Chaiyo',
  date: '2026-12-11',
  startHour: 13,
  hours: 2,
};

describe('โจทย์ที่ 3 bookings (Zod)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(async () => {
    await resetBookings();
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
    // ใบงานที่ 4: ฐานข้อมูลเติม bookingCode (null) และ createdAt ให้
    expect(res.body).toMatchObject({ id: 11, ...valid, bookingCode: null });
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
    // ใบงานที่ 4: params ตอบ errors[] รูปแบบเดียวกับ body/query
    expect(res.body.errors[0].field).toBe('id');
  });
});

// ใบงานที่ 4 โจทย์ที่ 3: bookings บน MySQL
describe('โจทย์ที่ 3 bookings บน MySQL (ใบงานที่ 4)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(async () => {
    await resetBookings();
    app = createTestApp();
  });

  it('ข้อมูลตั้งต้น: bookingCode เป็น null และ date ยังเป็น YYYY-MM-DD', async () => {
    const res = await call(app, 'GET', '/v1/bookings/1');
    expect(res.body).toMatchObject({ id: 1, date: '2026-12-07', bookingCode: null });
    expect(typeof res.body.createdAt).toBe('string');
  });

  it('POST ด้วย bookingCode ใหม่ → 201', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, bookingCode: 'BK-0001' },
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: 11, bookingCode: 'BK-0001', date: '2026-12-11' });
  });

  it('POST ด้วย bookingCode เดิม → 409 errors ระบุ field: bookingCode', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, bookingCode: 'BK-0001' },
    });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      statusCode: 409,
      message: 'ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว',
      errors: [{ field: 'bookingCode', message: 'bookingCode นี้ถูกใช้ไปแล้ว' }],
    });
  });

  it('POST bookingCode ยาวเกิน 20 → 400', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, bookingCode: 'X'.repeat(21) },
    });
    expect(res.status).toBe(400);
    expect(fieldErrors(res.body).bookingCode).toBe('bookingCode ต้องยาวไม่เกิน 20 อักขระ');
  });

  it('POST startHour + hours เกิน 20 → 400', async () => {
    const res = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, startHour: 18, hours: 3 },
    });
    expect(res.status).toBe(400);
    expect(fieldErrors(res.body)).toHaveProperty('hours');
  });

  it('PATCH แค่ hours: 4 กับแถวที่ startHour 18 → 400 จาก CHECK ของ MySQL', async () => {
    const created = await call(app, 'POST', '/v1/bookings', {
      body: { ...valid, startHour: 18, hours: 1 },
    });
    const res = await call(app, 'PATCH', `/v1/bookings/${created.body.id}`, {
      body: { hours: 4 },
    });
    expect(res.status).toBe(400);
    expect(fieldErrors(res.body).hours).toBe(
      'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
    );
  });

  it('PATCH id ที่ไม่มี → 404 ไม่ใช่ 500', async () => {
    const res = await call(app, 'PATCH', '/v1/bookings/9999', { body: { hours: 1 } });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('ไม่พบการจองรหัส 9999');
  });

  it('สร้างแอปใหม่ (≙ รีสตาร์ต) → การจองที่เพิ่มยังอยู่', async () => {
    const res = await call(createTestApp(), 'GET', '/v1/bookings/11');
    expect(res.status).toBe(200);
    expect(res.body.bookingCode).toBe('BK-0001');
  });

  it('กรอง room + date พร้อมกัน → meta นับจากฐานข้อมูล', async () => {
    const res = await call(app, 'GET', '/v1/bookings', {
      query: { room: 'R301', date: '2026-12-07' },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2]);
    expect(res.body.meta.total).toBe(2);
  });
});
