import { INestApplication } from '@nestjs/common';
import { api, createApp, expectError } from './setup-app.js';

// ผลที่ต้องได้ตามตารางใบงานตอน 5.3 (ทดสอบตามลำดับ เพราะ POST → PATCH → DELETE ต่อกัน)
describe('ตัวอย่างรวม books (ใบงานตอน 5.3)', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createApp()));
  afterAll(() => app.close());

  it('GET /v1/books?page=1&limit=3 → 200 รหัส 1–3 และ meta ถูกต้อง', async () => {
    const res = await api(app).get('/v1/books?page=1&limit=3').expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([1, 2, 3]);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 3,
      total: 10,
      totalPages: 4,
    });
  });

  it('ไม่ส่ง page/limit ใช้ค่าเริ่มต้น 1 และ 10', async () => {
    const res = await api(app).get('/v1/books').expect(200);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 10,
      totalPages: 1,
    });
  });

  it('GET /v1/books?category=programming → 200 รหัส 3, 6, 8', async () => {
    const res = await api(app)
      .get('/v1/books?category=programming')
      .expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([3, 6, 8]);
    expect(res.body.meta.total).toBe(3);
  });

  it('GET /v1/books?page=0 → 400', async () => {
    const res = await api(app).get('/v1/books?page=0').expect(400);
    expectError(res.body, 400);
    expect(res.body.message).toBe('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  });

  it('GET /v1/books?limit=100 → 400', async () => {
    const res = await api(app).get('/v1/books?limit=100').expect(400);
    expect(res.body.message).toBe('limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50');
  });

  it('GET /v1/books/search?q=ฐานข้อมูล → 200 รหัส 4 และ 10', async () => {
    const res = await api(app)
      .get('/v1/books/search')
      .query({ q: 'ฐานข้อมูล' })
      .expect(200);
    expect(res.body.data.map((b: any) => b.id)).toEqual([4, 10]);
  });

  it('GET /v1/books/search → 400 (ไม่มีคำค้น)', async () => {
    const res = await api(app).get('/v1/books/search').expect(400);
    expect(res.body.message).toBe('ต้องระบุคำค้น q ใน Query String');
  });

  it('GET /v1/books/3 → 200 อ็อบเจกต์ไม่ห่อ data', async () => {
    const res = await api(app).get('/v1/books/3').expect(200);
    expect(res.body.id).toBe(3);
    expect(res.body.data).toBeUndefined();
  });

  it('GET /v1/books/99 → 404', async () => {
    const res = await api(app).get('/v1/books/99').expect(404);
    expectError(res.body, 404);
    expect(res.body.message).toBe('ไม่พบหนังสือรหัส 99');
  });

  it('GET /v1/books/abc → 400 จาก ParseIntPipe', async () => {
    const res = await api(app).get('/v1/books/abc').expect(400);
    expect(res.body.message).toBe(
      'Validation failed (numeric string is expected)',
    );
  });

  it('POST /v1/books → 201 ได้รหัส 11', async () => {
    const res = await api(app)
      .post('/v1/books')
      .send({
        title: 'วิศวกรรมซอฟต์แวร์',
        author: 'สิรินทร์ ใจงาม',
        category: 'programming',
        price: 440,
        year: 2567,
      })
      .expect(201);
    expect(res.body.id).toBe(11);
  });

  it('POST /v1/books ที่ส่ง id มาเอง → 400', async () => {
    await api(app)
      .post('/v1/books')
      .send({
        id: 1,
        title: 'x',
        author: 'y',
        category: 'z',
        price: 1,
        year: 2567,
      })
      .expect(400);
  });

  it('PATCH /v1/books/3 → 200 ราคาเปลี่ยน เขตอื่นคงเดิม', async () => {
    const res = await api(app)
      .patch('/v1/books/3')
      .send({ price: 350 })
      .expect(200);
    expect(res.body).toMatchObject({
      id: 3,
      price: 350,
      title: 'โครงสร้างข้อมูลและอัลกอริทึม',
      year: 2564,
    });
  });

  it('DELETE /v1/books/11 → 204 ไม่มี body แล้วอ่านซ้ำได้ 404', async () => {
    const res = await api(app).delete('/v1/books/11').expect(204);
    expect(res.text).toBe('');
    await api(app).get('/v1/books/11').expect(404);
  });

  it('GET /books/3 (ไม่ระบุเวอร์ชัน) → 404', async () => {
    const res = await api(app).get('/books/3').expect(404);
    expect(res.body.message).toBe('Cannot GET /books/3');
  });

  it('/demo/types/42?page=2 → ค่าเป็น string ทั้งหมด (ใบงานตอน 2.3)', async () => {
    const res = await api(app)
      .get('/demo/types/42?page=2')
      .set('Accept-Language', 'th-TH')
      .expect(200);
    expect(res.body).toEqual({
      id: '42',
      idType: 'string',
      page: '2',
      pageType: 'string',
      acceptLanguage: 'th-TH',
    });
  });
});
