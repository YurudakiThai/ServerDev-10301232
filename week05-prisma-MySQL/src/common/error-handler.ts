import { Elysia, ValidationError } from 'elysia';
import { HttpError } from './errors';

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  404: 'Not Found',
  409: 'Conflict',
};

/**
 * "Pipe" ฉบับ Elysia (ยืมแนวคิดจาก week04)
 * Elysia รองรับ Standard Schema (Zod คือหนึ่งในนั้น) ในตัว:
 *   .get('/', handler, { query: QueryRestaurantSchema })
 * ไฟล์นี้แปลข้อผิดพลาดของเฟรมเวิร์กให้เป็นซอง JSON มาตรฐานรายวิชา { statusCode, message, errors[] }
 */
export const errorHandler = new Elysia({ name: 'error-handler' })
  .error({ HTTP: HttpError })
  .onError(({ code, error, set, path }) => {
    if (code === 'HTTP') {
      set.status = error.statusCode;
      if (error.errors) {
        return {
          statusCode: error.statusCode,
          message: error.message,
          errors: error.errors,
        };
      }
      return {
        statusCode: error.statusCode,
        message: error.message,
        error: STATUS_TEXT[error.statusCode] ?? 'Error',
      };
    }

    // ข้อมูลจาก query/params ไม่ผ่าน Zod
    if (code === 'VALIDATION') {
      const validation = error as ValidationError;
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

    if (code === 'NOT_FOUND') {
      set.status = 404;
      return {
        statusCode: 404,
        message: `ไม่พบเส้นทาง ${path}`,
        error: 'Not Found',
      };
    }

    if (code === 'PARSE') {
      set.status = 400;
      return {
        statusCode: 400,
        message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
        errors: [{ field: 'body', message: 'รูปแบบ JSON ไม่ถูกต้อง' }],
      };
    }

    // ข้อผิดพลาดที่ Prisma รู้จัก (ใบงานข้อ 1.6) — ตรวจจากรหัส Pxxxx บน error
    const prismaCode = (error as { code?: string } | null)?.code;
    if (prismaCode === 'P2003') {
      set.status = 409;
      return {
        statusCode: 409,
        message: 'ลบไม่ได้เพราะมีข้อมูลอื่นอ้างถึงอยู่',
        errors: [{ field: 'id', message: 'ยังมีข้อมูลในตารางอื่นอ้างถึงแถวนี้อยู่' }],
      };
    }
    if (prismaCode === 'P2002') {
      set.status = 409;
      return {
        statusCode: 409,
        message: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว',
        errors: [{ field: 'id', message: 'ค่าที่ส่งมาซ้ำกับแถวที่มีอยู่' }],
      };
    }
    if (prismaCode === 'P2025') {
      set.status = 404;
      return {
        statusCode: 404,
        message: 'ไม่พบข้อมูลที่ต้องการ',
        error: 'Not Found',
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
  .as('global');
