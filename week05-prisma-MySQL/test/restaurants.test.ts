import { beforeAll, describe, expect, it } from 'bun:test';
import { prisma } from '../src/db';
import { call, createTestApp, expectError, fieldErrors } from './helpers';

// ต้องมีข้อมูลใน week05_db แล้ว (bun run seed, bun run seed:restaurants, bun run seed:contacts)
describe('ตัวอย่างรวม restaurants (ใบงานตอน 4.5)', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('หน้าแรก page=1&limit=20 → 200 ได้ 20 รายการ พร้อม meta', async () => {
    const res = await call(app, 'GET', '/v1/restaurants?page=1&limit=20');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(20);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 13032, totalPages: 652 });
    expect(res.body.data[0]).toHaveProperty('district');
    expect(res.body.data[0]).toHaveProperty('province');
    expect(Array.isArray(res.body.data[0].foodTypes)).toBe(true);
  });

  it('ไม่ส่ง page/limit ใช้ค่าเริ่มต้น 1 และ 20', async () => {
    const res = await call(app, 'GET', '/v1/restaurants');
    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 20 });
  });

  it('province=เชียงใหม่ → 200 จำนวนร้านเท่ากับ 651', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', {
      query: { province: 'เชียงใหม่', page: 1, limit: 20 },
    });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(651);
    expect(res.body.data.every((r: any) => r.province === 'เชียงใหม่')).toBe(true);
  });

  it('foodType=Seafood → 200 ทุกรายการมี Seafood', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', { query: { foodType: 'Seafood' } });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThan(0);
    expect(res.body.data.every((r: any) => r.foodTypes.includes('Seafood'))).toBe(true);
  });

  it('province=ภูเก็ต และ foodType=Seafood → 200 เข้าเงื่อนไขทั้งสอง', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', {
      query: { province: 'ภูเก็ต', foodType: 'Seafood' },
    });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThan(0);
    expect(
      res.body.data.every((r: any) => r.province === 'ภูเก็ต' && r.foodTypes.includes('Seafood')),
    ).toBe(true);
  });

  it('q=ครัว → 200 ค้นขึ้นต้นชื่อ (startsWith)', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', { query: { q: 'ครัว' } });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThan(0);
    expect(res.body.data.every((r: any) => r.nameTh.startsWith('ครัว'))).toBe(true);
  });

  it('michelinOnly=true → 200 จำนวนร้านเท่ากับ 29', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', { query: { michelinOnly: 'true' } });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(29);
    expect(res.body.data.every((r: any) => r.michelinCount > 0)).toBe(true);
  });

  it('ร้านรหัส 1 → 200 มี district/province/region เป็นชื่อ', async () => {
    const res = await call(app, 'GET', '/v1/restaurants/1');
    expect(res.status).toBe(200);
    expect(typeof res.body.district).toBe('string');
    expect(typeof res.body.province).toBe('string');
    expect(typeof res.body.region).toBe('string');
    expect(res.body.district).not.toHaveProperty('name');
  });

  it('page=99999 → 200 data ว่าง meta ยังบอกจำนวนหน้าจริง', async () => {
    const res = await call(app, 'GET', '/v1/restaurants?page=99999&limit=20');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(13032);
    expect(res.body.meta.totalPages).toBe(652);
  });

  it('limit=5000 → 400', async () => {
    const res = await call(app, 'GET', '/v1/restaurants?page=1&limit=5000');
    expect(res.status).toBe(400);
    expectError(res.body, 400);
    expect(fieldErrors(res.body).limit).toBe('limit ต้องไม่เกิน 100 รายการต่อหน้า');
  });

  it('province ที่ไม่มีอยู่ → 200 data อาเรย์ว่าง (ไม่ใช่ 404)', async () => {
    const res = await call(app, 'GET', '/v1/restaurants', {
      query: { province: 'ไม่มีจังหวัดนี้' },
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(0);
  });

  it('michelinOnly=yes → 400', async () => {
    const res = await call(app, 'GET', '/v1/restaurants?michelinOnly=yes');
    expect(res.status).toBe(400);
    expect(fieldErrors(res.body).michelinOnly).toBe('michelinOnly ต้องเป็น true หรือ false');
  });

  it('รหัส 999999 → 404', async () => {
    const res = await call(app, 'GET', '/v1/restaurants/999999');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('ไม่พบร้านอาหารรหัส 999999');
  });

  it('รหัส abc → 400 field id', async () => {
    const res = await call(app, 'GET', '/v1/restaurants/abc');
    expect(res.status).toBe(400);
    expect(fieldErrors(res.body).id).toBe('id ต้องเป็นจำนวนเต็ม');
  });
});

describe('โจทย์ปฏิบัติการตอนที่ 6', () => {
  let app: ReturnType<typeof createTestApp>;
  beforeAll(() => {
    app = createTestApp();
  });

  it('6.2 GET /v1/regions/:name/restaurants คืนร้านในภาค + กรอง foodType ได้', async () => {
    const res = await call(app, 'GET', `/v1/regions/${encodeURIComponent('ภาคใต้')}/restaurants`);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(2403);
    expect(res.body.data.every((r: any) => r.foodTypes.length >= 0)).toBe(true);

    const filtered = await call(
      app,
      'GET',
      `/v1/regions/${encodeURIComponent('ภาคใต้')}/restaurants?foodType=Seafood`,
    );
    expect(filtered.status).toBe(200);
    expect(filtered.body.meta.total).toBe(635);
    expect(filtered.body.data.every((r: any) => r.foodTypes.includes('Seafood'))).toBe(true);
  });

  it('6.3 GET /v1/provinces/summary เรียงมาก→น้อย และผลรวมเท่ากับ 13032', async () => {
    const res = await call(app, 'GET', '/v1/provinces/summary');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(77);
    const counts = res.body.data.map((p: any) => p.restaurantCount);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(counts.reduce((s: number, n: number) => s + n, 0)).toBe(13032);
    expect(res.body.data[0]).toMatchObject({ province: 'ประจวบคีรีขันธ์', restaurantCount: 1020 });
  });

  it('6.4 GET /v1/restaurants/michelin → 29 ร้าน พร้อมปีและระดับ', async () => {
    const res = await call(app, 'GET', '/v1/restaurants/michelin');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(29);
    for (const r of res.body.data) {
      expect(Array.isArray(r.awards)).toBe(true);
      expect(r.awards.length).toBeGreaterThan(0);
      expect(r.awards[0]).toHaveProperty('year');
      expect(r.awards[0]).toHaveProperty('level');
    }
  });

  it('6.5 hasInstagram=true → 188 ร้าน และ findAll ไม่มีคอลัมน์ช่องทางติดต่อ', async () => {
    const res = await call(app, 'GET', '/v1/restaurants?hasInstagram=true');
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(188);
    expect(res.body.data[0]).not.toHaveProperty('instagram');

    const bad = await call(app, 'GET', '/v1/restaurants?hasInstagram=yes');
    expect(bad.status).toBe(400);
    expect(fieldErrors(bad.body).hasInstagram).toBe('hasInstagram ต้องเป็น true หรือ false');
  });

  it('6.5 findOne คืนสี่ช่องทางติดต่อ และแถวยังมี 13,032 แถวเท่าเดิม', async () => {
    const res = await call(app, 'GET', '/v1/restaurants/1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('instagram');
    expect(res.body).toHaveProperty('line');
    expect(res.body).toHaveProperty('tiktok');
    expect(res.body).toHaveProperty('youtube');
    expect(await prisma.restaurant.count()).toBe(13032);
  });

  it('1.6 ลบจังหวัดที่ยังมีอำเภออ้างถึง → 409 จาก P2003 (ไม่ใช่ 500)', async () => {
    const res = await call(app, 'DELETE', '/v1/provinces/1');
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('ลบไม่ได้เพราะมีข้อมูลอื่นอ้างถึงอยู่');
    expect(res.body.errors[0].field).toBe('id');
    // ลบไม่สำเร็จจริง ข้อมูลจังหวัดยังอยู่
    expect(await prisma.province.count()).toBe(77);
  });

  it('3.2 $queryRaw กับ contains ให้ผลเท่ากันบน pgrust (แยกตัวพิมพ์)', async () => {
    // รวมคำค้นที่มีอักขระพิเศษของ LIKE (% _) — ฝั่ง ORM ต้อง escape ก่อนจึงจะเท่ากับ STRPOS
    for (const q of ['ครัว', 'aim', 'AIM', '97%', '%', '_']) {
      const raw = await call(app, 'GET', '/v1/restaurants/search/raw', { query: { q } });
      const orm = await call(app, 'GET', '/v1/restaurants/search/orm', { query: { q } });
      expect(raw.status).toBe(200);
      expect(orm.status).toBe(200);
      expect(raw.body.map((r: any) => r.id)).toEqual(orm.body.map((r: any) => r.id));
    }
    // pgrust แยกตัวพิมพ์ใหญ่พิมพ์เล็ก: 'aim' ไม่พบ แต่ 'AIM' พบ
    const lower = await call(app, 'GET', '/v1/restaurants/search/orm', { query: { q: 'aim' } });
    const upper = await call(app, 'GET', '/v1/restaurants/search/orm', { query: { q: 'AIM' } });
    expect(lower.body).toHaveLength(0);
    expect(upper.body.length).toBeGreaterThan(0);
  });

  it('อักขระพิเศษ LIKE (% _) ใน q ของ findAll ถูก escape: 97% ได้ร้านเดียว, 9_% ได้ 0', async () => {
    const exact = await call(app, 'GET', '/v1/restaurants', { query: { q: '97%' } });
    expect(exact.status).toBe(200);
    expect(exact.body.meta.total).toBe(1);
    expect(exact.body.data[0].nameTh).toBe('97% Nothing But Cocoa');

    // ถ้าไม่ escape เครื่องหมาย _ และ % จะเป็นไวลด์การ์ด แล้วจะไปเจอ "995 Roasted Duck" ฯลฯ
    const wildcard = await call(app, 'GET', '/v1/restaurants', { query: { q: '9_%' } });
    expect(wildcard.status).toBe(200);
    expect(wildcard.body.meta.total).toBe(0);
  });
});
