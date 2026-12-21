import { expect } from 'bun:test';
import { createApp } from '../src/app';

export type ApiResult = { status: number; body: any; text: string };

// รับเฉพาะสิ่งที่ต้องใช้จริง (handle) จึงไม่ผูกกับ generic ที่ซับซ้อนของ Elysia
export type AppUnderTest = {
  handle(request: Request): Response | Promise<Response>;
};

/** สร้างแอปใหม่ทุกชุดทดสอบ ข้อมูลในหน่วยความจำจึงเริ่มจากชุดตั้งต้นเสมอ */
export const createTestApp = () => createApp();

/**
 * เรียก API ผ่าน Web Standard Request ตรง ๆ ไม่ต้องเปิดพอร์ต
 * เป็นจุดที่ Elysia ต่างจาก NestJS + supertest ชัดเจน: app.handle() รับ Request ได้เลย
 */
export async function call(
  app: AppUnderTest,
  method: string,
  path: string,
  options: {
    body?: unknown;
    query?: Record<string, string | number>;
    headers?: Record<string, string>;
  } = {},
): Promise<ApiResult> {
  const url = new URL(`http://localhost${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { ...options.headers };
  let payload: string | undefined;
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(options.body);
  }

  const res = await app.handle(
    new Request(url.toString(), { method, headers, body: payload }),
  );
  const text = await res.text();

  let body: any;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = text;
  }

  return { status: res.status, body, text };
}

/** รูปแบบข้อผิดพลาดมาตรฐาน: statusCode + message + errors[] */
export function expectError(body: any, status: number) {
  expect(body.statusCode).toBe(status);
  expect(typeof body.message).toBe('string');
}

/** แปลง errors[] เป็น { ชื่อเขตข้อมูล: ข้อความ } เพื่อเขียนเทสต์ได้สั้นลง */
export function fieldErrors(body: any): Record<string, string> {
  return Object.fromEntries(
    (body.errors ?? []).map((e: { field: string; message: string }) => [
      e.field,
      e.message,
    ]),
  );
}
