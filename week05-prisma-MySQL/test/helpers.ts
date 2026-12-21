import { expect } from 'bun:test';
import { createApp } from '../src/app';

export type ApiResult = { status: number; body: any; text: string };

export type AppUnderTest = {
  handle(request: Request): Response | Promise<Response>;
};

export const createTestApp = () => createApp();

/** เรียก API ผ่าน Web Standard Request ตรง ๆ ไม่ต้องเปิดพอร์ต (เทียบ app.handle() ของ week04) */
export async function call(
  app: AppUnderTest,
  method: string,
  path: string,
  options: { query?: Record<string, string | number> } = {},
): Promise<ApiResult> {
  const url = new URL(`http://localhost${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(key, String(value));
  }
  const res = await app.handle(new Request(url.toString(), { method }));
  const text = await res.text();
  let body: any;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = text;
  }
  return { status: res.status, body, text };
}

export function expectError(body: any, status: number) {
  expect(body.statusCode).toBe(status);
  expect(typeof body.message).toBe('string');
}

export function fieldErrors(body: any): Record<string, string> {
  return Object.fromEntries(
    (body.errors ?? []).map((e: { field: string; message: string }) => [e.field, e.message]),
  );
}
