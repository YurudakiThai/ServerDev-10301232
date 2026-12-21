import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

async function bootstrap() {
  // ตั้งข้อความมาตรฐานของ Zod เป็นภาษาไทยก่อนสร้างแอปพลิเคชัน (ใบงานตอน 3.2)
  z.config(z.locales.th());
  const app = setupApp(await NestFactory.create(AppModule));
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
