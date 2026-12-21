// ข้อผิดพลาดระดับธุรกิจ (ไม่ใช่การตรวจ Schema) เช่น 404
// Elysia ไม่มี NotFoundException ของ NestJS เราจึงใช้ Error ตัวเดียว
// แล้วให้ error-handler แปลงเป็น JSON รูปแบบเดียวกับใบงาน
export class HttpError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

export const notFound = (message: string) => new HttpError(404, message);
