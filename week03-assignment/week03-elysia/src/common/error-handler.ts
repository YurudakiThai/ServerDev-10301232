import { Elysia, ValidationError } from 'elysia';
import { HttpError } from './errors';

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  404: 'Not Found',
};

/**
 * "Pipe" ฉบับ Elysia
 *
 * NestJS ต้องเขียนคลาส ZodValidationPipe เองแล้วผูกทีละพารามิเตอร์
 * Elysia รองรับ Standard Schema (Zod คือหนึ่งในนั้น) ในตัว:
 *   .get('/', handler, { query: QueryBooksSchema })
 * เฟรมเวิร์กจะ safeParse ให้ก่อนถึง handler และแทนที่ context ด้วยค่าที่ coerce แล้ว
 *
 * ไฟล์นี้ทำหน้าที่เพียง "แปล" ข้อผิดพลาดของเฟรมเวิร์กให้เป็นซอง JSON
 * ตามมาตรฐานรายวิชา { statusCode, message, errors[] } เท่านั้น
 */
export const errorHandler = new Elysia({ name: 'error-handler' })
  .error({ HTTP: HttpError })
  .onError(({ code, error, set, path }) => {
    // 404 ที่ Service โยนมา (เช่น "ไม่พบหนังสือรหัส 99")
    if (code === 'HTTP') {
      set.status = error.statusCode;
      return {
        statusCode: error.statusCode,
        message: error.message,
        error: STATUS_TEXT[error.statusCode] ?? 'Error',
      };
    }

    // ข้อมูลจาก body/query/params ไม่ผ่าน Zod
    if (code === 'VALIDATION') {
      const validation = error as ValidationError;

      // Route Parameter: คงรูปแบบมาตรฐานของ ParseIntPipe ไว้ตามใบงาน
      // (400 และไม่มีอาเรย์ errors) เพื่อไม่ให้ API Contract เดิมแตก
      if (validation.type === 'params') {
        set.status = 400;
        return {
          statusCode: 400,
          message: 'Validation failed (numeric string is expected)',
          error: 'Bad Request',
        };
      }

      // Body / Query: รูปแบบเดียวกับ ZodValidationPipe ของ NestJS
      set.status = 400;
      return {
        statusCode: 400,
        message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
        errors: validation.all.map((issue) => ({
          field: issue.path && issue.path !== 'root' ? issue.path : 'body',
          message: issue.message,
        })),
      };
    }

    // ไม่มีเส้นทางนี้ (เช่นเรียก /books โดยไม่ใส่ /v1)
    if (code === 'NOT_FOUND') {
      set.status = 404;
      return {
        statusCode: 404,
        message: `ไม่พบเส้นทาง ${path}`,
        error: 'Not Found',
      };
    }

    // JSON เสียรูป
    if (code === 'PARSE') {
      set.status = 400;
      return {
        statusCode: 400,
        message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
        errors: [{ field: 'body', message: 'รูปแบบ JSON ไม่ถูกต้อง' }],
      };
    }

    console.error('[unhandled]', error);
    set.status = 500;
    return {
      statusCode: 500,
      message: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์',
      error: 'Internal Server Error',
    };
  })
  // ต้องเป็น global scope ไม่งั้น onError จะถูก encapsulate อยู่ใน plugin นี้
  // และไม่จับ error ของ route ที่อยู่ใน plugin ลูก (books, menus, ...)
  .as('global');
