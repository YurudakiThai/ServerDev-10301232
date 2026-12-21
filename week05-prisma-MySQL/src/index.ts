import { createApp } from './app';
import { prisma } from './db';

const port = Number(process.env.PORT ?? 3000);
const app = createApp().listen(port);

console.log(`🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`);
console.log(`📘 OpenAPI docs at http://${app.server?.hostname}:${app.server?.port}/openapi`);

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
