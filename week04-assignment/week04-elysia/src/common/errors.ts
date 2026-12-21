// ข้อผิดพลาดระดับธุรกิจ (ไม่ใช่การตรวจ Schema) เช่น 404
// Elysia ไม่มี NotFoundException ของ NestJS เราจึงใช้ Error ตัวเดียว
// แล้วให้ error-handler แปลงเป็น JSON รูปแบบเดียวกับใบงาน
export class HttpError extends Error {
  readonly statusCode: number;
  // 400/409 จากฐานข้อมูลต้องมี errors[] รูปแบบเดียวกับ Zod (ใบงานที่ 4 ตอน 7)
  readonly errors?: { field: string; message: string }[];

  constructor(
    statusCode: number,
    message: string,
    errors?: { field: string; message: string }[],
  ) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export const notFound = (message: string) => new HttpError(404, message);
