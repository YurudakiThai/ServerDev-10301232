// ข้อผิดพลาดระดับธุรกิจ (ไม่ใช่การตรวจ Schema) เช่น 404 — เทียบ NotFoundException ของ NestJS
export class HttpError extends Error {
  readonly statusCode: number;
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

export const conflict = (message: string, errors?: { field: string; message: string }[]) =>
  new HttpError(409, message, errors);
