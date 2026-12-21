import { INestApplication, VersioningType } from '@nestjs/common';

// ตั้งค่าที่ใช้ร่วมกันระหว่าง main.ts กับชุดทดสอบ e2e
// ถ้าไม่เรียกในชุดทดสอบด้วย เส้นทาง /v1/... จะหาไม่เจอ (404) ทั้งที่รันจริงได้
export function setupApp(app: INestApplication): INestApplication {
  app.enableVersioning({ type: VersioningType.URI });
  return app;
}
