import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

// สร้างแอปใหม่ทุกชุดทดสอบ ข้อมูลในหน่วยความจำจึงเริ่มจากชุดตั้งต้นเสมอ
export async function createApp(): Promise<INestApplication> {
  // ชุดทดสอบไม่ได้ผ่าน main.ts ข้อความมาตรฐานของ Zod จึงต้องตั้งเป็นภาษาไทยตรงนี้
  z.config(z.locales.th());
  const mod = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = setupApp(mod.createNestApplication());
  await app.init();
  return app;
}

export const api = (app: INestApplication) => request(app.getHttpServer());

// รูปแบบข้อผิดพลาดจาก ZodValidationPipe: statusCode + message + errors[]
export function expectError(body: any, status: number) {
  expect(body.statusCode).toBe(status);
  expect(typeof body.message).toBe('string');
}

// แปลง errors[] เป็น { ชื่อเขตข้อมูล: ข้อความ } เพื่อเขียนเทสต์ได้สั้นลง
export function fieldErrors(body: any): Record<string, string> {
  return Object.fromEntries(
    (body.errors ?? []).map((e: { field: string; message: string }) => [
      e.field,
      e.message,
    ]),
  );
}
