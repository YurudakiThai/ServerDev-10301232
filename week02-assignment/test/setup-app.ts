import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

// สร้างแอปใหม่ทุกชุดทดสอบ ข้อมูลในหน่วยความจำจึงเริ่มจากชุดตั้งต้นเสมอ
export async function createApp(): Promise<INestApplication> {
  const mod = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = setupApp(mod.createNestApplication());
  await app.init();
  return app;
}

export const api = (app: INestApplication) => request(app.getHttpServer());

// รูปแบบข้อผิดพลาดที่ใบงานบังคับ: ต้องมี statusCode และ message
export function expectError(body: any, status: number) {
  expect(body.statusCode).toBe(status);
  expect(typeof body.message).toBe('string');
}
