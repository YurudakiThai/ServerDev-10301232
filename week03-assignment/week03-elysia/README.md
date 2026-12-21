# งานที่ 3 · ฉบับ ElysiaJS 🦊

> **การตรวจสอบและแปลงข้อมูลด้วย Zod — คิดฉีกกรอบจาก NestJS สู่ ElysiaJS**
>
> โครงงานเดียวกับใบงานที่ 3 (`../assigment_coding/`) ทุกเส้นทาง กฎ และรูปแบบข้อผิดพลาด
> แต่เปลี่ยนเฟรมเวิร์กจาก NestJS มาเป็น **ElysiaJS + Bun** โดยยังใช้ **Zod เป็นแหล่งความจริงเดียว**

- ElysiaJS 1.4 · Bun 1.4 · Zod 4 · TypeScript 7
- 24 เส้นทางภายใต้ `/v1` (books, equipments, menus, bookings)
- ตรวจข้อมูลทุก `body` / `query` / `params` ด้วย Zod ผ่าน **Standard Schema** ของ Elysia
- ข้อผิดพลาดภาษาไทยรูปแบบเดียวกันทั้งหมด: `{ statusCode, message, errors[] }`
- **99 เคสทดสอบ** ด้วย `bun:test` ผ่าน `app.handle(new Request(...))` โดยไม่ต้องเปิดพอร์ต
- เอกสาร **OpenAPI อัตโนมัติ** ที่ `/openapi` (สร้างจาก Zod Schema เดียวกัน)
- ลูกค้า **Eden Treaty** ที่รู้ชนิดข้อมูลทุกเส้นทางจาก Type ของ `App`

---

## ทำไมต้อง "ฉีกกรอบ"

ใบงานที่ 3 สอนแนวคิดสำคัญ 3 อย่าง คือ

1. TypeScript ตรวจชนิดแค่ตอนคอมไพล์ (Type Erasure) จึงต้องตรวจที่ Runtime
2. กฎทุกอย่างควรอยู่ใน **Zod Schema เดียว** แล้วสกัด Type ด้วย `z.infer`
3. ข้อผิดพลาดต้องมีรูปแบบเดียวทั้งโครงการ เพื่อให้ฝั่งผู้เรียกใช้จัดการได้

แนวคิดทั้งสาม**ไม่ผูกกับ NestJS เลย** — `ZodValidationPipe` เป็นเพียงวิธีหนึ่งในการนำแนวคิดไปใช้
ElysiaJS มีกลไกตรวจข้อมูลก่อนถึง handler ในตัวผ่าน [Standard Schema](https://github.com/standard-schema/standard-schema)
(Zod 4 ทำตามข้อกำหนดนี้) เราจึงไม่ต้องเขียน Pipe class, ไม่ต้องมี Decorator, ไม่ต้องมี DI container
แต่ยังได้ผลลัพธ์เดียวกัน — และได้ของแถมเป็น OpenAPI กับ Type-safe client ที่มาจาก Schema ชุดเดิม

---

## เริ่มใช้งาน

```bash
cd week03-elysia
bun install

bun run dev                  # http://localhost:3000  (auto-reload)
bun run demo                 # สาธิตทุกเส้นทาง (ต้องมี curl + jq) — เปิดเซิร์ฟเวอร์อีกหน้าต่างก่อน
bun run test                 # 99 เคส
bun run typecheck            # tsc --noEmit
bun run example:eden         # ลูกค้า Eden Treaty (ต้องเปิดเซิร์ฟเวอร์ก่อน)
```

เปิดเอกสารแบบ interactive ได้ที่ **<http://localhost:3000/openapi>**
หรือดึง JSON ดิบที่ **<http://localhost:3000/openapi/json>**

ทดสอบด้วยมือ: เปิด [`requests.http`](requests.http) ใน VS Code แล้วคลิก "Send Request"
(รันตามลำดับ เพราะ POST สร้างรหัส 11, 12, … ต่อจากข้อมูลตั้งต้น)

> ต้องมี [Bun](https://bun.sh) 1.4 ขึ้นไป — Elysia รันบน Node ได้ผ่าน `@elysiajs/node`
> แต่โครงงานนี้เลือก Bun เพื่อใช้ test runner และ `app.handle()` แบบไม่ต้องเปิดเซิร์ฟเวอร์

---

## เส้นทางทั้งหมด (24 เส้นทางภายใต้ `/v1`)

| ทรัพยากร    | เส้นทาง                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| books      | `GET /v1/books` · `GET /v1/books/search?q=` · `GET /v1/books/:id` · `POST` · `PATCH /:id` · `DELETE /:id` |
| equipments | `GET /v1/equipments` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                      |
| menus      | `GET /v1/menus` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                           |
| bookings   | `GET /v1/bookings` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                        |

เส้นทางเสริม (ไม่ผ่าน versioning): `GET /` · `GET /demo/types/:id` · `GET /openapi` · `GET /openapi/json`

---

## โครงสร้าง

```
week03-elysia/
├── src/
│   ├── index.ts                     # listen + log URL
│   ├── app.ts                       # createApp(): ประกอบทุก plugin + openapi + z.locales.th()
│   ├── common/
│   │   ├── error-handler.ts         # onError: ValidationError → 400 { statusCode, message, errors[] }
│   │   ├── errors.ts                # HttpError + notFound()
│   │   ├── pagination.ts            # data + meta
│   │   └── schemas/
│   │       ├── pagination.ts        # page / limit (z.coerce) + q
│   │       └── date.ts              # YYYY-MM-DD + ต้องมีจริงในปฏิทิน
│   ├── books/
│   │   ├── books.data.ts            # ข้อมูลตั้งต้น 10 รายการ
│   │   ├── book.schema.ts           # Zod Schema + z.infer + id params schema
│   │   ├── books.service.ts         # in-memory service
│   │   └── books.routes.ts          # Elysia plugin (prefix /books)
│   ├── equipments/ …
│   ├── menus/ …
│   └── bookings/ …
├── test/
│   ├── helpers.ts                   # call(app, method, path) ผ่าน app.handle
│   ├── books.test.ts
│   ├── equipments.test.ts
│   ├── menus.test.ts
│   ├── bookings.test.ts
│   ├── app.test.ts                  # /, /demo, OpenAPI, data isolation
│   └── eden.test.ts                 # Eden Treaty
├── examples/eden-client.ts
├── demo/script.bash
└── requests.http
```

---

## "Pipe" หายไปไหน — จาก NestJS สู่ Elysia

### NestJS (ฉบับที่ `../assigment_coding/`)

```ts
@Get()
findAll(@Query(new ZodValidationPipe(QueryBooksSchema)) query: QueryBooksDto) {
  return this.booksService.findAll(query.category, query.page, query.limit);
}
```

### Elysia (ฉบับนี้)

```ts
.get('', ({ books, query }) => books.findAll(query.category, query.page, query.limit), {
  query: QueryBooksSchema,
})
```

ทั้งสองแบบมีลำดับการทำงานเหมือนกัน: **ตรวจ → แปลง → ส่งต่อ handler** ต่างกันที่ Elysia
ทำขั้นตอนนี้ให้ในตัว เพราะรู้จัก Standard Schema ส่วนสิ่งที่เราต้องเขียนเองมีเพียง
"ตัวแปลข้อผิดพลาด" ให้เป็น JSON ตามมาตรฐานรายวิชาใน `error-handler.ts`

```ts
// src/common/error-handler.ts (แก่น)
if (code === "VALIDATION") {
  const validation = error as ValidationError;

  // Route Parameter: คงรูปแบบ ParseIntPipe ของ NestJS ไว้
  if (validation.type === "params") {
    set.status = 400;
    return {
      statusCode: 400,
      message: "Validation failed (numeric string is expected)",
      error: "Bad Request",
    };
  }

  return {
    statusCode: 400,
    message: "ข้อมูลที่ส่งมาไม่ถูกต้อง",
    errors: validation.all.map((issue) => ({
      field: issue.path && issue.path !== "root" ? issue.path : "body",
      message: issue.message,
    })),
  };
}
```

จุดสำคัญคือ `validation.all` — Elysia แปลง `issues` ของ Standard Schema ให้เป็นรายการ
`{ path, message, summary, value }` แล้ว เราจึงแมปเป็น `{ field, message }` ได้ตรง ๆ
แม้แต่ error ระดับอ็อบเจกต์ (`.refine()` / `.strict()`) ที่มี path เป็น `root` ก็จัดการได้

> **กับดักที่เจอจริง:** plugin ของ Elysia ถูก encapsulate โดยค่าเริ่มต้น
> `onError` ใน plugin จึงไม่จับ error ของ route ที่อยู่ใน plugin ลูก
> ต้องปิดท้ายด้วย `.as('global')` ไม่งั้นจะได้ 422 ดิบของ Elysia แทน 400 ของเรา

### ตารางเทียบแนวคิด

| ประเด็น               | NestJS (`../assigment_coding/`)           | ElysiaJS (ที่นี่)                                           |
| -------------------- | ----------------------------------------- | ------------------------------------------------------- |
| เส้นทาง/Controller    | `@Controller`, `@Get`, `@Post`            | `new Elysia({ prefix })` + `.get/.post/...`             |
| Module / DI          | `@Module`, providers                      | plugin + `.decorate('books', new BooksService())`       |
| ตรวจ Body/Query      | `ZodValidationPipe` ผูกทีละพารามิเตอร์        | route option `{ body: Schema, query: Schema }`          |
| ตรวจ Route Parameter | `ParseIntPipe`                            | `{ params: z.object({ id: z.coerce.number().int() }) }` |
| แปลงข้อความเป็นตัวเลข   | `z.coerce` ใน Pipe + `@Query()`           | `z.coerce` + Elysia แทนค่า context ด้วยผลที่ parse แล้ว      |
| ข้อผิดพลาด 400         | `throw new BadRequestException(...)`      | `ValidationError` → `onError`                           |
| 404                  | `NotFoundException`                       | `throw new HttpError(404, ...)` → `onError`             |
| 201 / 204            | `@HttpCode(201 / 204)`                    | `status(201, ...)` / `status(204)`                      |
| Versioning `/v1`     | `app.enableVersioning({ type: URI })`     | `new Elysia({ prefix: '/v1' })`                         |
| เอกสาร API           | ติดตั้ง Swagger plugin เพิ่ม                   | `@elysiajs/openapi` อ่าน Schema เดิม                      |
| Type-safe client     | ต้อง generate จาก OpenAPI                  | `treaty<App>(...)` ใช้ Type ของ App โดยตรง               |
| e2e test             | Jest/Vitest + supertest + เปิด HTTP server | `bun:test` + `app.handle(new Request(...))`             |

---

## กฎของแต่ละทรัพยากร (เหมือนใบงานเป๊ะ)

| ทรัพยากร    | เขตข้อมูลใน Body                                                                                                                        | กฎข้ามเขตข้อมูล (`.refine`)                       | Query String                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------- |
| books      | title 1–150 · author 1–100 · category 7 ค่า · price int 0–10000 · year int 2500–2600                                                   | —                                              | category, page, limit                       |
| equipments | name 1–120 · type ∈ camera/laptop/sensor/projector · status ∈ available/borrowed/repair · pricePerDay int 0–5000 · year int 2550–2569 | `status === 'repair'` → `pricePerDay` ต้องเป็น 0 | type (alias: category), status, page, limit |
| menus      | name 1–120 · shop 1–60 · category ∈ rice/noodle/drink/dessert · price int 10–500 · spicyLevel int 0–5                                 | category drink/dessert → `spicyLevel` ต้องเป็น 0 | category, shop, maxPrice, page, limit       |
| bookings   | room ∈ R301/R302/R401/R402 · bookedBy 1–80 · date YYYY-MM-DD ที่มีจริง · startHour int 8–18 · hours int 1–4                               | `startHour + hours ≤ 20`                       | room, date, page, limit                     |

หลักการที่ใช้ร่วมกัน

- **POST** ใช้ `z.object()` → คีย์ที่ไม่ได้ประกาศ (เช่น `id`, `isVerified`) ถูกตัดทิ้งเงียบ ๆ
  ผู้เรียกใช้จึงกำหนด `id` เองไม่ได้ (กัน Mass Assignment)
- **PATCH** ใช้ `.partial().strict()` → คีย์แปลกปลอมได้ 400 ทันที และ `.refine()` บังคับให้ส่งอย่างน้อย 1 เขต
  ส่ง `{ "id": 99 }` จึงได้ **errors 2 รายการ** (พบคีย์ที่ไม่รู้จัก + body ว่างหลังตัด `id` ออก)
- **Query String** ใช้ `z.coerce.number()` เพราะค่าจาก query เป็นข้อความเสมอ
  และใช้ `z.preprocess` กัน `?maxPrice=` (ค่าว่าง) กลายเป็น 0 โดยไม่ตั้งใจ
- PATCH ตรวจกฎข้ามเขตข้อมูลได้เท่าที่เห็นใน body (ถ้าส่งมาเขตเดียว ระบบไม่รู้ค่าที่มีอยู่เดิม)

---

## รูปแบบข้อผิดพลาด (400)

```json
{
  "statusCode": 400,
  "message": "ข้อมูลที่ส่งมาไม่ถูกต้อง",
  "errors": [{ "field": "price", "message": "ราคาต้องไม่ติดลบ" }]
}
```

- `field` มาจาก `issue.path` ของ Zod (Elysia ให้มาเป็น `"a.b"` หรือ `"root"`)
- path ว่าง/`root` (เช่น `.strict()` หรือ `.refine()` ระดับอ็อบเจกต์) → `"body"`
- ข้อความมาตรฐานของ Zod เป็นภาษาไทยด้วย `z.config(z.locales.th())` ใน `src/app.ts`
- Route Parameter ที่ไม่ใช่ตัวเลข (`GET /v1/books/abc`) ตอบ 400 **โดยไม่มี `errors[]`**
  เพื่อคงรูปแบบของ `ParseIntPipe` ตามใบงาน
- 404 จาก Service ยังเป็น `{ statusCode: 404, message: "ไม่พบหนังสือรหัส 99", error: "Not Found" }`

ตัวอย่างจริง

```jsonc
// GET /v1/books?page=0
{ "statusCode": 400, "message": "ข้อมูลที่ส่งมาไม่ถูกต้อง",
  "errors": [{ "field": "page", "message": "page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป" }] }

// PATCH /v1/books/3  { "id": 99 }
{ "statusCode": 400, "message": "ข้อมูลที่ส่งมาไม่ถูกต้อง",
  "errors": [
    { "field": "body", "message": "พบคีย์ที่ไม่รู้จัก: \"id\"" },
    { "field": "body", "message": "ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล" }
  ] }

// GET /v1/books/abc
{ "statusCode": 400, "message": "Validation failed (numeric string is expected)", "error": "Bad Request" }
```

---

## ผลการทำงานจริง (จาก `bun run demo`)

```
=== ตัวอย่างรวม books (ใบงานตอน 5.3) ===
GET    /v1/books?page=1&limit=3           200  {"ids":[1,2,3],"meta":{"page":1,"limit":3,"total":10,"totalPages":4}}
GET    /v1/books?page=0                   400  errors: [{"field":"page","message":"page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป"}]
GET    /v1/books?limit=100                400  errors: [{"field":"limit",...}]
GET    /v1/books?category=unknown         400  errors: [{"field":"category",...}]
GET    /v1/books/search?q=                400  errors: [{"field":"q",...}]
POST   /v1/books (ไม่ส่ง title)           400  errors: title (ข้อความมาตรฐาน) + price (ข้อความกำหนดเอง)
POST   /v1/books (แอบส่ง id: 1)           201  {"id":11,...}   ← id ถูกตัดทิ้ง
PATCH  /v1/books/3 ({})                   400  errors: [{"field":"body","message":"ต้องระบุข้อมูล..."}]
PATCH  /v1/books/3 ({"id":99})            400  errors: 2 รายการ (คีย์ที่ไม่รู้จัก + body ว่าง)
PATCH  /v1/books/3 ({"price":350})        200  ราคาเปลี่ยน เขตอื่นคงเดิม
GET    /v1/books/abc                      400  {"message":"Validation failed (numeric string is expected)"}  ← params schema
GET    /v1/books/99                       404  {"message":"ไม่พบหนังสือรหัส 99"}
DELETE /v1/books/11                       204

=== equipments ===
POST   status=repair, pricePerDay=200     400  errors: [{"field":"pricePerDay","message":"อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0"}]
POST   status=repair, pricePerDay=0       201  id 12

=== menus ===
POST   category=drink, spicyLevel=3       400  errors: [{"field":"spicyLevel","message":"เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0"}]
GET    /v1/menus?maxPrice=-1              400  errors: [{"field":"maxPrice",...}]

=== bookings ===
GET    /v1/bookings?date=07-12-2026       400  errors: [{"field":"date","message":"วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD"}]
GET    /v1/bookings?date=2026-02-31       400  errors: [{"field":"date","message":"ไม่มีวันที่นี้อยู่จริงในปฏิทิน"}]
POST   startHour=18, hours=3              400  errors: [{"field":"hours","message":"เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา"}]
```

---

## ชุดทดสอบ 99 เคส

```bash
bun run test
#  99 pass
#  0 fail
#  331 expect() calls
#  Ran 99 tests across 6 files.
```

จุดที่ต่างจาก NestJS ชัดเจนคือ **ไม่ต้องเปิด HTTP server และไม่ต้องใช้ supertest**
เพราะ Elysia รับ `Request` มาตรฐานของ Web ได้โดยตรง

```ts
// test/helpers.ts
const res = await app.handle(
  new Request(url, { method, headers, body: payload }),
);
```

ข้อดีที่ได้จริง

- เร็ว (ทั้ง 99 เคสใช้เวลาราว 0.5 วินาที)
- ไม่มีพอร์ตชนกัน ไม่มี process ค้าง
- `createApp()` สร้างแอปใหม่ทุกชุดทดสอบ ข้อมูล in-memory จึงเริ่มจากชุดตั้งต้นเสมอ
  (มีเทสต์ `createApp() สองครั้งแยกข้อมูลกัน` ยืนยันด้วย)

---

## OpenAPI จาก Schema เดียว

`@elysiajs/openapi` อ่าน Standard Schema แล้วแปลงเป็น JSON Schema ให้อัตโนมัติ
จึงไม่ต้องเขียนเอกสารซ้ำกับกฎตรวจข้อมูล

```ts
new Elysia().use(
  openapi({
    path: "/openapi",
    documentation: {
      info: { title: "Week 03 · Books API (ElysiaJS)", version: "1.0.0" },
    },
  }),
);
```

- UI: <http://localhost:3000/openapi>
- JSON: <http://localhost:3000/openapi/json>
- ทุกเส้นทางมี `tags`, `summary` ภาษาไทย และ body/query schema ครบ
- `GET /v1/books` ในเอกสารแสดง `page`, `limit` เป็น integer พร้อมค่า default จาก Zod

---

## Eden Treaty — Type-safe client โดยไม่ต้อง generate

```ts
import { treaty } from "@elysiajs/eden";
import type { App } from "./src/app";

const api = treaty<App>("http://localhost:3000");

const { data, error } = await api.v1.books.get({
  query: { page: 1, limit: 3 },
});
//      ^? { data: Book[]; meta: {...} } | null
```

- `data` และ `error` มีชนิดตาม Schema จริง
- ถ้าพิมพ์ `price: '250'` (ข้อความ) โปรแกรมจะคอมไพล์ไม่ผ่านทันที
- ตัวอย่างรันได้จริง: [`examples/eden-client.ts`](examples/eden-client.ts)

```bash
bun run dev            # หน้าต่างที่ 1
bun run example:eden   # หน้าต่างที่ 2
```

---

## ความสอดคล้องกับใบงาน

| ข้อกำหนดในใบงาน                             | ฉบับ ElysiaJS                                                         |
| ------------------------------------------ | -------------------------------------------------------------------- |
| ใช้ Zod Schema กับทุกเส้นทางที่รับ Body/Query     | ✅ ทุกเส้นทาง (`{ body, query }`) ใช้ Schema จาก `*.schema.ts`          |
| ห้ามมี `if` ตรวจชนิด/ขอบเขตใน Controller      | ✅ handler ทุกตัวไม่มี `if` ตรวจข้อมูล (เหลือเพียง error-handler กลาง)       |
| ห้ามให้ผู้เรียกกำหนด `id` ผ่าน Body              | ✅ Zod strip คีย์เกิน และ Elysia แทน `body` ด้วยผลที่ parse แล้ว (เทสต์ยืนยัน) |
| PATCH ต้องปฏิเสธ Body ว่าง `{}`               | ✅ `.refine()` + `.strict()` (ได้ 2 errors เมื่อส่ง `{ id }`)            |
| 400 ต้องมี `statusCode`, `message`, `errors` | ✅ รูปแบบเดียวกันทุกเส้นทาง ยกเว้น params ที่คงรูปแบบ ParseIntPipe ตามใบงาน   |
| Route Parameter ใช้รูปแบบมาตรฐานของ NestJS   | ✅ `GET /v1/books/abc` → 400 ไม่มี `errors[]`                          |
| `.http` ต้องมีกรณีผิดอย่างน้อย 6 แบบ             | ✅ `requests.http` มีมากกว่า 20 กรณี ครบทุกเส้นทาง                        |
| 24 เส้นทางภายใต้ `/v1`                       | ✅ 4 ทรัพยากร × 6 เส้นทาง                                              |

> **หมายเหตุเรื่อง Pipe:** ใบงานระบุชื่อ `ZodValidationPipe` ของ NestJS โดยตรง
> ฉบับนี้คง _พฤติกรรม_ ครบทุกข้อ แต่เปลี่ยน _กลไก_ เป็น Standard Schema + `onError` ของ Elysia
> ถ้าผู้สอนต้องการโครงสร้าง NestJS ตามใบงานเป๊ะ ให้ใช้ฉบับที่ [`../assigment_coding/`](../assigment_coding/README.md)
> ซึ่งผ่านข้อกำหนดเชิงโครงสร้างครบ และมี API Contract เดียวกัน

---

## คำถามที่อาจถูกถาม

**1. ทำไมเลือก ElysiaJS?**

เพราะมันบังคับให้เราแยก "กฎของข้อมูล" ออกจาก "เฟรมเวิร์ก" อย่างแท้จริง
Schema ไฟล์เดียวใช้ได้ทั้งตรวจ request, สร้าง OpenAPI และสร้าง Type ให้ client
ไม่มี Decorator Metadata, ไม่มี DI container, ไม่มี `reflect-metadata` — น้อยชิ้นส่วนกว่า
และรันบน Bun ซึ่งให้ทั้ง runtime และ test runner ในตัว

**2. Elysia รู้จัก Zod ได้อย่างไร?**

ผ่าน [Standard Schema](https://github.com/standard-schema/standard-schema)
ซึ่งเป็นข้อกำหนดกลางที่ Zod 4, Valibot, ArkType, Effect Schema ฯลฯ ทำตาม
Elysia จึงรับ Schema จากไลบรารีไหนก็ได้ในช่อง `body` / `query` / `params` เดียวกัน

**3. ทำไมไม่ใช้ `t` (TypeBox) ของ Elysia?**

เพราะใบงานกำหนดให้ใช้ Zod และต้องการให้ Schema ชุดเดียวใช้ร่วมกับฉบับ NestJS ได้
Elysia รองรับทั้งสองแบบ แต่การใช้ Zod ทำให้ `z.infer` และข้อความภาษาไทย (`z.locales.th()`)
ทำงานเหมือนต้นฉบับทุกประการ

**4. `ZodValidationPipe` หายไปไหน?**

ถูกแทนด้วยสองส่วน: (ก) route option `{ query: Schema }` ที่เฟรมเวิร์กตรวจให้ก่อน handler
(ข) `error-handler.ts` ที่แปลง `ValidationError` เป็น JSON มาตรฐานรายวิชา
ผลลัพธ์เท่ากัน แต่โค้ดที่ต้องดูแลเองเหลือไฟล์เดียว

**5. ทำไมต้อง `.as('global')`?**

Elysia ห่อ plugin ด้วย scope เพื่อไม่ให้ hook รั่วข้าม plugin
ถ้าไม่ประกาศ `global` นั้น `onError` จะจับได้เฉพาะ route ใน plugin เดียวกัน
ผลคือ route ลูกจะตอบ 422 ดิบของ Elysia แทน 400 ที่เราออกแบบ

**6. `z.coerce` ยังจำเป็นไหม?**

จำเป็น เพราะ query string เป็นข้อความเสมอ (`?page=2` → `"2"`) Elysia แทนค่า `query`
ด้วยผลที่ parse แล้ว ดังนั้น handler จึงได้ `page` เป็น `number` จริง
(ต่างจาก NestJS ที่ Pipe คืนค่าให้เฉพาะพารามิเตอร์ที่ผูก Pipe เท่านั้น)

**7. Eden Treaty ต่างจาก OpenAPI client generator อย่างไร?**

Eden ใช้ Type ของ App โดยตรง ไม่ต้อง generate ไฟล์กลางและไม่ต้อง sync เอกสาร
ข้อแลกเปลี่ยนคือ client ต้องอยู่ในโปรเจกต์ TypeScript ที่ import Type ของ server ได้
ส่วน OpenAPI ยังมีไว้ให้ client ภาษาอื่นหรือเครื่องมือภายนอกใช้

**8. Elysia เร็วกว่า NestJS จริงไหม?**

โดยทั่วไป Elysia/Bun มี overhead ต่อคำขอต่ำกว่า Express/NestJS แต่โครงงานนี้เป็น in-memory
จึงยังไม่ได้วัด benchmark จริง — สิ่งที่วัดได้แน่ ๆ คือ test 99 เคสใช้เวลาราว 0.5 วินาที
เพราะไม่ต้องเปิด server หรือใช้ supertest

**9. ข้อจำกัดที่แลกมา?**

- ผูกกับ Bun พอสมควร (จะรันบน Node ต้องใช้ adapter)
- ระบบนิเวศเล็กกว่า NestJS (ไม่มี DI, module, guard, interceptor สำเร็จรูป)
- ทีมที่คุ้น Decorator ของ NestJS ต้องปรับ mental model
- การ debug plugin scope (`as('global')`) เป็นกับดักที่ NestJS ไม่มี

---

## สรุป

ฉบับนี้พิสูจน์ว่าแนวคิดของใบงานที่ 3 — **Single Source of Truth ด้วย Zod, ตรวจที่ Runtime,
และข้อผิดพลาดรูปแบบเดียว** — ไม่ได้ผูกกับ NestJS เลย

สิ่งที่เปลี่ยนคือ _กลไก_: Pipe class → Standard Schema + `onError`
สิ่งที่ได้เพิ่มคือ _ของแถมจาก Schema เดียวกัน_: OpenAPI ที่ `/openapi`, Eden Treaty,
และ e2e test ที่รันได้โดยไม่ต้องเปิดพอร์ต

ถ้า NestJS คือ "โรงงานที่มีแผนกครบ" ElysiaJS คือ "เครื่องมือชิ้นเดียวที่คมพอจะทำงานเดียวกันได้"
— เลือกให้เหมาะกับขนาดทีมและโจทย์ ไม่ใช่ตามกระแส
