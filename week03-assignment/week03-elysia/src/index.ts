import { createApp } from './app';

const port = Number(process.env.PORT ?? 3000);

const app = createApp().listen(port);

console.log(
  `🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`,
);
console.log(
  `📘 OpenAPI docs at http://${app.server?.hostname}:${app.server?.port}/openapi`,
);
