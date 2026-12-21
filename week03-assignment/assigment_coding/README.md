# งานที่ 3 · การตรวจสอบและแปลงข้อมูลด้วย Pipe และ Zod

ต่อยอดจาก `books-api` ของใบงานที่ 2 โดยย้ายกฎตรวจสอบข้อมูลทั้งหมดจาก `if` ใน Controller
ไปเป็น **Zod Schema** + **`ZodValidationPipe`** ตัวเดียวที่ใช้ร่วมกันทุกเส้นทาง
(ใบงาน: [`../03-Pipe-Validation-Zod.docx`](../03-Pipe-Validation-Zod.docx))

- NestJS 12 · ESM · Zod 4 · Vitest + supertest · Bun
- ข้อมูลอยู่ในหน่วยความจำ (repositories จำลอง) รีสตาร์ตแล้วกลับเป็นชุดตั้งต้น 10 รายการ
- **ไม่มี `if` ตรวจชนิดหรือขอบเขตข้อมูลใน Controller เหลืออยู่เลย**

## วิธีรัน

```bash
bun install
bun run start:dev            # เปิดเซิร์ฟเวอร์ที่ http://localhost:3000

# อีกหน้าต่างหนึ่ง
bash demo/script.bash        # สาธิตทุกเส้นทาง (ต้องมี curl + jq)
bun run test:e2e             # ชุดทดสอบ e2e 93 เคส
bun run lint                 # oxlint --type-aware
bun run build                # nest build
```

ทดสอบด้วยมือ: เปิด [`requests.http`](requests.http) ใน VS Code แล้วคลิก "Send Request"
(รันตามลำดับ เพราะ POST สร้างรหัส 11, 12, … ต่อจากข้อมูลตั้งต้น)

## เส้นทางทั้งหมด (24 เส้นทาง ภายใต้ `/v1`)

| ทรัพยากร    | เส้นทาง                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| books      | `GET /v1/books` · `GET /v1/books/search?q=` · `GET /v1/books/:id` · `POST` · `PATCH /:id` · `DELETE /:id` |
| equipments | `GET /v1/equipments` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                      |
| menus      | `GET /v1/menus` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                           |
| bookings   | `GET /v1/bookings` · `/search?q=` · `/:id` · `POST` · `PATCH /:id` · `DELETE /:id`                        |

`GET /v1/:resource/:id` ที่ `id` ไม่ใช่ตัวเลขยังใช้ `ParseIntPipe` ตามเดิม (400 รูปแบบมาตรฐานของ NestJS)
ส่วน `@Body()` และ `@Query()` ทุกเส้นทางใช้ `ZodValidationPipe`

## โครงสร้าง

```
src/
├── common/
│   ├── pipes/zod-validation.pipe.ts     # Pipe กลาง: safeParse → 400 { statusCode, message, errors }
│   ├── schemas/pagination.schema.ts     # page/limit (z.coerce) และ q ของ /search
│   ├── schemas/date.schema.ts           # YYYY-MM-DD + ต้องมีจริงในปฏิทิน
│   └── pagination.ts                    # ห่อผลด้วย data + meta
├── books/schemas/book.schema.ts         # Schema + z.infer ของ books
├── equipments/schemas/equipment.schema.ts
├── menus/schemas/menu.schema.ts
├── bookings/schemas/booking.schema.ts
└── */…controller.ts                     # ไม่มี if ตรวจข้อมูล เหลือเพียงผูก Pipe
test/                                    # e2e ต่อทรัพยากร + setup-app.ts
demo/script.bash                         # สคริปต์สาธิต
requests.http                            # API Contract สำหรับ REST Client
```

## กฎของแต่ละทรัพยากร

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
- **Query String** ใช้ `z.coerce.number()` เพราะค่าจาก `@Query()` เป็นข้อความเสมอ
  และใช้ `z.preprocess` กัน `?maxPrice=` (ค่าว่าง) กลายเป็น 0 โดยไม่ตั้งใจ
- PATCH ตรวจกฎข้ามเขตข้อมูลได้เท่าที่เห็นใน body (ถ้าส่งมาเขตเดียว ระบบไม่รู้ค่าที่มีอยู่เดิม)

## รูปแบบข้อผิดพลาด (400)

```json
{
  "statusCode": 400,
  "message": "ข้อมูลที่ส่งมาไม่ถูกต้อง",
  "errors": [{ "field": "price", "message": "ราคาต้องไม่ติดลบ" }]
}
```

- `ZodValidationPipe` แปลง `result.error.issues` เป็น `{ field, message }` โดย `field` มาจาก `issue.path.join('.')`
  และถ้า path ว่าง (เช่น `.strict()` หรือ `.refine()` ระดับอ็อบเจกต์) จะใช้ `"body"`
- ตั้งข้อความมาตรฐานของ Zod เป็นภาษาไทยด้วย `z.config(z.locales.th())` ใน `src/main.ts`
  (ชุดทดสอบเรียกใน `test/setup-app.ts` ด้วย เพราะไม่ผ่าน `main.ts`)
- ข้อความที่กำหนดเองในแต่ละกฎ (เช่น "ราคาต้องไม่ติดลบ") ยังคงถูกใช้ตามเดิม

## ผลการทำงานจริง (จาก `bash demo/script.bash`)

```
=== ตัวอย่างรวม books (ใบงานตอน 5.3) ===
GET    /v1/books?page=1&limit=3           200  {"ids":[1,2,3],"meta":{"page":1,"limit":3,"total":10,"totalPages":4}}
GET    /v1/books?page=0                   400  {"statusCode":400,"message":"ข้อมูลที่ส่งมาไม่ถูกต้อง","errors":[{"field":"page","message":"page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป"}]}
GET    /v1/books?category=unknown         400  errors: [{ field: "category", ... }]
GET    /v1/books/search?q=                400  errors: [{ field: "q", ... }]
POST   /v1/books (ไม่ส่ง title)           400  errors: [{ field: "title" }, { field: "price", message: "ราคาต้องไม่ติดลบ" }]
POST   /v1/books (แอบส่ง id: 1)           201  {"id":12,...}   ← id ถูกตัดทิ้ง
PATCH  /v1/books/3 ({})                   400  errors: [{ field: "body", message: "ต้องระบุข้อมูล..." }]
PATCH  /v1/books/3 ({"id":99})            400  errors: 2 รายการ (คีย์ที่ไม่รู้จัก + body ว่าง)
GET    /v1/books/abc                      400  {"message":"Validation failed (numeric string is expected)",...}  ← ParseIntPipe
GET    /v1/books/99                       404  {"message":"ไม่พบหนังสือรหัส 99",...}
```

```
=== equipments ===
POST   status=repair, pricePerDay=200     400  errors: [{ field: "pricePerDay", message: "อุปกรณ์ที่อยู่ระหว่างซ่อมต้องตั้ง pricePerDay เป็น 0" }]
POST   status=repair, pricePerDay=0       201  id 12

=== menus ===
POST   category=drink, spicyLevel=3       400  errors: [{ field: "spicyLevel", message: "เมนูหมวด drink และ dessert ต้องมี spicyLevel เป็น 0" }]
GET    /v1/menus?maxPrice=                200  ไม่กรอง (preprocess ค่าว่างเป็น undefined)

=== bookings ===
GET    /v1/bookings?date=07-12-2026       400  errors: [{ field: "date", message: "วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD" }]
GET    /v1/bookings?date=2026-02-31       400  errors: [{ field: "date", message: "ไม่มีวันที่นี้อยู่จริงในปฏิทิน" }]
POST   startHour=18, hours=3              400  errors: [{ field: "hours", message: "เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา" }]
```

## สิ่งที่เปลี่ยนจากใบงานที่ 2

| ประเด็น                   | ใบงานที่ 2                                 | ใบงานที่ 3                                    |
| ------------------------ | ---------------------------------------- | ------------------------------------------- |
| ที่เก็บกฎ                   | `body-validator.ts` + `if` ใน Controller | Zod Schema ใน `*/schemas/*.ts`              |
| ชนิดข้อมูล                  | คลาส DTO (หายตอน Runtime)                | `z.infer<typeof Schema>` เกิดจาก Schema เดียว |
| คีย์ส่วนเกินใน POST          | 400 "ไม่รับเขตข้อมูล id"                     | ตัดทิ้งเงียบ ๆ (strip)                          |
| คีย์ส่วนเกินใน PATCH         | 400                                      | 400 จาก `.strict()`                         |
| PATCH body ว่าง           | 400 ข้อความกำหนดเอง                       | 400 จาก `.refine()`                         |
| รูปแบบ 400                | `{ statusCode, message }`                | `{ statusCode, message, errors[] }`         |
| ข้อความมาตรฐาน            | เขียนเองทุกข้อความ                          | `z.locales.th()` + ข้อความเฉพาะกฎ            |
| จำนวน `if` ใน Controller | หลายจุด                                   | 0                                           |

## ลำดับนำเสนอ (ประมาณ 5 นาที)

1. **ปัญหา** — DTO ของ TypeScript หายตอนรัน (Type Erasure) → สาธิต `POST /v1/books` ที่แอบส่ง `id: 1`
   แล้วเทียบกับตอนใช้ Zod (id ถูกตัดทิ้ง ได้รหัส 11)
2. **Pipe** — แสดง `ZodValidationPipe` 5 บรรทัดหลัก: `safeParse` → `issues.map` → `BadRequestException`
   และตำแหน่งของ Pipe ใน Request Lifecycle (หลัง Guard ก่อน Controller)
3. **Schema เดียว** — เปิด `book.schema.ts`: `z.object`, `z.enum`, `z.coerce`, `.partial().strict()`, `.refine`
   ชี้ว่า `CreateBookDto` มาจาก `z.infer` ไม่ได้เขียนซ้ำ
4. **กฎข้ามเขตข้อมูล** — สาธิต equipments `status=repair` + `pricePerDay=200` → 400
   และ bookings `startHour: 18, hours: 3` → 400
5. **ผลลัพธ์** — รัน `demo/script.bash` ให้เห็น 400 รูปแบบเดียวกันทุกเส้นทาง และ `bun run test:e2e` ผ่าน 93 เคส

## คำถามที่อาจถูกถาม

**1. ทำไมกำหนด `price: number` ใน DTO แล้วยังต้องตรวจอีก?**
เพราะ TypeScript ตรวจเฉพาะตอนคอมไพล์ (Compile-time) เมื่อรันจริงชนิดถูกลบทั้งหมด (Type Erasure)
ค่า `"price": "แพงมาก"` จึงเข้าถึง Service ได้ ถ้าไม่ตรวจที่ Pipe ก็จะได้ข้อมูลผิดชนิดไปเก็บในระบบ

**2. Pipe ทำงานตรงไหนของ Request Lifecycle?**
หลัง Middleware และ Guard แต่ก่อนถึงเมธ็อดของ Controller จึงหยุดคำขอผิดได้ก่อน的业务 Logic
และข้อผิดพลาดที่ Pipe โยน (`BadRequestException`) จะถูก Exception Filter แปลงเป็น JSON 400

**3. ทำไมใช้ `safeParse` ไม่ใช้ `parse`?**
`parse` โยน `ZodError` ซึ่ง NestJS ไม่รู้จัก จะกลายเป็น 500 ส่วน `safeParse` คืน `success: false`
พร้อม `issues` ให้เราแปลงเป็น 400 ที่มี `errors[]` ตามมาตรฐานรายวิชาได้เอง

**4. ทำไม POST ตัดคีย์เกินทิ้ง แต่ PATCH กลับปฏิเสธ?**
POST: ผู้เรียกมักส่งคีย์เกินมาโดยไม่ตั้งใจ การตัดทิ้งทำให้ยังทำงานต่อได้อย่างปลอดภัย
PATCH: การแก้ข้อมูลที่มีอยู่แล้วความผิดพลาดมีราคาสูงกว่า จึงแจ้ง 400 ให้รู้ตัวว่าส่งผิด (ใบงานตอน 3.5)

**5. ทำไม Query String ต้องใช้ `z.coerce.number()`?**
`@Query()` ให้ค่าเป็นข้อความเสมอ (`?page=2` ได้ `"2"`) ถ้าใช้ `z.number()` จะไม่ผ่าน
`z.coerce` แปลงเป็นตัวเลขก่อนแล้วจึงตรวจ `.int().min().max()` ตามลำดับ

**6. `ZodValidationPipe` ต่างจาก `StandardSchemaValidationPipe` ของ NestJS 12 อย่างไร?**
ทั้งคู่รับ Schema เดียวกันได้ แต่ตัวสำเร็จรูปคืน `message` เป็นอาเรย์ข้อความที่รวมชื่อเขตข้อมูลไว้ในข้อความ
ส่วน Pipe ที่เขียนเองแยก `field` ออกมาเป็นเขตข้อมูล จึงนำไปจับคู่กับช่องกรอกในฟอร์มได้ง่ายกว่า
และควบคุมรูปแบบคำตอบได้ตามมาตรฐานรายวิชา
