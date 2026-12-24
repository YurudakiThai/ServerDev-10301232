# งานที่ 5 · อ่านข้อมูลข้ามตารางด้วย ORM (Prisma 7 + ElysiaJS + pgrust)

> ต่อยอดจากงานที่ 4: เพิ่มข้อมูลร้านอาหารจริงจากชุดข้อมูล ททท. (13,032 รายการ)
> เข้าฐานข้อมูลด้วย **Prisma Migrate** แล้วอ่านข้ามตาราง 7 ตารางผ่าน **Prisma Client**
> ครอบคลุม `include` / `select` / `some` / `none` / `_count` / `$queryRaw` และงานเพิ่มคอลัมน์บนตารางที่มีข้อมูลแล้ว

- **ElysiaJS 1.4 + Bun 1.5**: HTTP และตัวรันเทสต์ (โครงสร้างเดียวกับ week04-elysia)
- **Prisma 7.10.1 + `@prisma/adapter-pg` + `pg`**: ORM และ Migration
- **pgrust 0.4-beta** (PostgreSQL 18 ใน Docker): ฐานข้อมูล `week05_db`
- **Zod 4**: กฎของ query/params — ข้อความ error ตรงตามใบงานทุกตัวอักษร
- **3 Migration · 22 เคสใน `bun test` (ผ่าน 22) · 21 คำขอใน `scripts/demo.sh` · 27 คำขอใน `requests.http` (ผ่าน `bun run http`)**

> **ต่างจากใบงาน (ได้รับอนุญาต):** ใบงานกำหนด NestJS + Prisma + MySQL (adapter-mariadb)
> งานนี้ใช้ **ElysiaJS + Prisma 7 + pgrust (PostgreSQL)** แทน โดยคงแนวคิดและคำตอบทุกข้อของใบงานไว้
> ส่วนที่ต่างเชิงไวยากรณ์/ชนิดข้อมูลอธิบายไว้ในหัวข้อ "ความต่างจากใบงาน (MySQL → pgrust)" ด้านล่าง

---

## ความต่างจากใบงาน (MySQL → pgrust)

| หัวข้อ | ใบงาน (MySQL) | งานนี้ (pgrust / PostgreSQL 18) |
| --- | --- | --- |
| ฐานข้อมูล | `books_db` (MySQL `utf8mb4_unicode_ci`) | `week05_db` (pgrust, `UTF8`) — แยกฐานข้อมูลจากงานที่ 4 เพื่อไม่ให้ตาราง `books`/`bookings`/`_sqlx_migrations` ปนกับ Prisma Drift |
| ไดรเวอร์ Prisma | `@prisma/adapter-mariadb` | `@prisma/adapter-pg` + `pg` (`new PrismaClient({ adapter: new PrismaPg(...) })`) |
| ที่เก็บ `DATABASE_URL` | ใน `schema.prisma` | `prisma.config.ts` (Prisma 7 ไม่มี `url` ใน datasource แล้ว) |
| ชนิดคอลัมน์อัตโนมัติ | `AUTO_INCREMENT` | `SERIAL` (Prisma สร้างให้จาก `@default(autoincrement())`) |
| เวลา | `DATETIME(3)` | `TIMESTAMP(3)` |
| Collation | `utf8mb4_unicode_ci` ไม่แยกตัวพิมพ์ (ci) | `UTF8` ค่าเริ่มต้นแยกตัวพิมพ์ (`'A' = 'a'` เป็น `false`) |
| ค้นข้อความ | `LIKE '%...%'` ตาม collation ci / `LOCATE(CAST(? AS BINARY), ...)` | `LIKE` แยกตัวพิมพ์, `STRPOS(...)` แทน `LOCATE` |
| ตัวยึดค่า | `?` | `$1, $2, ...` |
| `SHOW GRANTS` | ตรวจสิทธิ์สร้าง shadow DB | pgrust สร้างฐานข้อมูล `prisma_migrate_shadow_db_*` ให้อัตโนมัติใน `migrate dev` (ทดสอบแล้ว) |

### ผลกระทบที่ต้องบันทึกไว้ (ข้อ 3.2)

บน MySQL คอลัมน์ `nameTh` เป็น `utf8mb4_unicode_ci` → ฝั่ง ORM (`contains`) ค้น `aim` จะเจอ `AIM Phuket`
ส่วนฝั่ง `$queryRaw` ที่ใช้ `CAST(... AS BINARY)` แยกตัวพิมพ์จึงได้ 0 แถว (สองวิธีให้ผลต่างกัน)

บน **pgrust** ทั้ง `LIKE '%aim%'` และ `STRPOS` แยกตัวพิมพ์เหมือนกัน จึงได้ 0 แถวทั้งคู่ และคำค้นภาษาไทยได้ผลเท่ากัน
(ตารางผลจริงอยู่หัวข้อ "คำตอบใบงานข้อ 3.2") — นี่คือความต่างของฐานข้อมูล ไม่ใช่ความผิดของโค้ด

### การแปลงไฟล์ต้นฉบับ

ไฟล์ต้นฉบับ `restaurant.json` ของ ททท. มีคีย์ภาษาอังกฤษตัวพิมพ์ใหญ่ (`PLACE_ID`, `PLACE_NAME_TH`, ...)
และห่ออาเรย์ไว้ใน object คีย์เดียว ใบงานใช้ไฟล์ `prisma/restaurants.json` รูปแบบ `SeedRow`
สคริปต์ `scripts/transform-restaurants.ts` จึงแปลงให้:

```bash
bun run transform /path/to/restaurant.json   # อ่านค่าเริ่มต้นจาก ../restaurant.json หรือ RAW_RESTAURANTS
```

ผลลัพธ์: `prisma/restaurants.json` (13,032 แถว) และ `prisma/restaurants-contacts.json` (314 ร้าน)
โดยตัด 3 ระเบียนที่ไม่มีข้อมูลพื้นที่ (13,035 → 13,032) และแปลงช่องทางติดต่อที่ค่าคือ `"-"` หรือช่องว่างเป็น `null`

---

## วิธีรัน

### สิ่งที่ต้องมี

- Bun ≥ 1.5, Node ≥ 22 (Prisma CLI), Docker
- คอนเทนเนอร์ pgrust จากงานที่ 4 (`books-pgrust`, พอร์ต 5432)

```bash
# 1) เริ่ม pgrust (ถ้ายังไม่รัน)
docker start books-pgrust

# 2) ตั้งค่า .env (ดู .env.example) — ฐานข้อมูล week05_db ถูกสร้างให้อัตโนมัติโดย migrate dev
cp .env.example .env   # แก้รหัสผ่านจริง

# 3) ติดตั้งและสร้าง Prisma Client
bun install
bun run db:generate

# 4) สร้างตารางทั้ง 3 migration
bun run db:migrate

# 5) ใส่ข้อมูล
bun run seed              # books 10 เล่ม
bun run seed:restaurants  # 13,032 ร้าน + 27,515 ประเภท + 84 รางวัล
bun run seed:contacts     # เติม 4 ช่องทางติดต่อ 314 ร้าน

# 6) เปิดเซิร์ฟเวอร์ (http://localhost:3000, เอกสารที่ /openapi)
bun run start             # หรือ bun run dev
PRISMA_LOG=query bun run start   # ดูคำสั่ง SQL ที่ Prisma ส่งจริง

# 7) ทดสอบ / สาธิต
bun test
bash scripts/demo.sh      # ต้องเปิดเซิร์ฟเวอร์ก่อน (BASE_URL=... ปรับพอร์ตได้)
bun run http              # รันทุกคำขอใน requests.http แล้วเทียบรหัสสถานะ (bun run http http://localhost:3001 เพื่อเปลี่ยนพอร์ต)
```

> หมายเหตุ: `prisma migrate reset` และ `drop database` เป็นคำสั่งลบข้อมูล — ระหว่างพัฒนาผู้เรียนยืนยันเองก่อนรัน

---

## โครงสร้าง

```
week05-prisma-MySQL/
├── prisma/
│   ├── schema.prisma            # Book + 7 model ร้านอาหาร (@@map ชื่อตารางแบบขีดล่าง)
│   ├── migrations/
│   │   ├── 20261221032211_create_books_table/
│   │   ├── 20261221032407_add_restaurant_tables/
│   │   └── 20261221032652_add_restaurant_contacts/   # 6.5 เพิ่ม 4 คอลัมน์ที่ว่างได้
│   ├── restaurants.json         # แปลงแล้ว 13,032 แถว
│   ├── restaurants-contacts.json# 314 ร้าน × 4 ช่องทาง
│   ├── seed-books.ts
│   ├── seed-restaurants.ts      # ตารางอ้างอิง → ร้าน → ตารางเชื่อม → รางวัล
│   └── seed-contacts.ts         # updateMany เติมช่องทาง ไม่สร้างแถวใหม่
├── prisma.config.ts             # Prisma 7: datasource.url อยู่ที่นี่
├── scripts/
│   ├── transform-restaurants.ts # แปลงไฟล์ต้นฉบับ ททท.
│   ├── demo.sh                  # ยิงทุกกรณีด้วย curl
│   └── run-http.ts              # รัน requests.http ผ่าน Bun.fetch
├── requests.http                # VS Code REST Client / rest.nvim
├── src/
│   ├── app.ts                   # Elysia + OpenAPI + errorHandler + /v1
│   ├── db.ts                    # PrismaClient + PrismaPg adapter (เปิด query log ได้)
│   ├── common/errors.ts         # HttpError / notFound
│   ├── common/error-handler.ts  # แปล error เป็น { statusCode, message, errors[] } + P2003/P2002/P2025
│   ├── restaurants/
│   │   ├── restaurant.schema.ts     # QueryRestaurantSchema / RestaurantIdParamSchema
│   │   ├── restaurants.service.ts   # buildWhere, findAll, findOne, findMichelin, searchRaw/Orm
│   │   └── restaurants.routes.ts
│   ├── regions/regions.ts       # 6.2 GET /v1/regions/:name/restaurants
│   └── provinces/provinces.ts   # 6.3 GET /v1/provinces/summary + 1.6 DELETE /v1/provinces/:id
└── test/
    ├── helpers.ts
    └── restaurants.test.ts      # 22 เคส
```

### การแบ่งหน้าที่ (เทียบแนวคิด week04)

| ชั้น | ไฟล์ | หน้าที่ |
| --- | --- | --- |
| Route/Controller | `src/restaurants/restaurants.routes.ts`, `regions.ts`, `provinces.ts` | กำหนดเส้นทาง ผูก Zod schema — ไม่มีกฎธุรกิจ |
| Validation | `restaurant.schema.ts` | กฎ page/limit/province/foodType/q/michelinOnly/hasInstagram/id |
| Service | `restaurants.service.ts` | `buildWhere` ประกอบเงื่อนไข, `select`/`include`/`_count`, แบนผลลัพธ์, 404 |
| Data access | `src/db.ts` → `src/generated/prisma/` | Prisma Client (adapter pg) — สร้างจาก schema |
| Error | `src/common/error-handler.ts` | 400 จาก Zod, 404, 409 (P2003), 500 |

---

## แบบจำลองข้อมูล

7 ตารางของร้านอาหาร + ตาราง `books` จากงานที่ 4 (ดู `prisma/schema.prisma`)

```
regions 1─* provinces 1─* districts 1─* restaurants *─* food_types  (ผ่าน restaurant_food_types)
                                              │
                                              └─* michelin_awards  (PK: restaurantId + year)
```

| ตาราง | จำนวนแถวที่ seed ได้จริง | หมายเหตุ |
| --- | ---: | --- |
| `restaurants` | 13,032 | ต้นฉบับ 13,035 ตัด 3 ที่ไม่มีข้อมูลพื้นที่ |
| `restaurant_food_types` | 27,515 | ร้านไม่มีประเภทอาหารเลย 5 ร้าน |
| `michelin_awards` | 84 | 29 ร้าน (ร้าน 1 แห่งมีข้อมูล `MICHELIN_DATA` เป็นปีล้วนไม่มี `:` → `level` เป็น `null` 6 แถว) |
| `districts` | 599 | ชื่ออำเภอซ้ำข้ามจังหวัด จึงใช้ `@@unique([provinceId, name])` |
| `provinces` | 77 | `name` unique |
| `regions` | 5 | ภาคกลาง 3,729 · ภาคเหนือ 3,261 · ภาคใต้ 2,403 · ตะวันออกเฉียงเหนือ 1,995 · ตะวันออก 1,644 |
| `food_types` | 26 | จาก `FOOD_TYPE_LABEL` |
| `books` | 10 | ยกจากงานที่ 4 |

Migration:
1. `create_books_table` — ตาราง `books` (ตามงานที่ 4)
2. `add_restaurant_tables` — 7 ตารางร้านอาหาร, `onDelete: Restrict` (พื้นที่) / `Cascade` (ตารางเชื่อม/รางวัล), `@@index([postcode])`, `@@index([nameTh])`
3. `add_restaurant_contacts` — เพิ่ม `instagram`, `line`, `tiktok`, `youtube` เป็น `VARCHAR(255) NULL`

---

## คำตอบใบงาน

### ข้อ 0.6 ผลตั้งต้น (ก่อนเพิ่มความสัมพันธ์)

| คำขอ | ผลที่ได้จริง / สิ่งที่สังเกต |
| --- | --- |
| `GET /v1/restaurants?page=1&limit=20` (ฉบับตั้งต้น `findMany` เฉย ๆ) | แต่ละรายการมีฟิลด์แบนจากตาราง `restaurants` เช่น `id`, `tatPlaceId`, `nameTh`, ..., `districtId` (ตัวเลข) ไม่มีชื่ออำเภอ ชื่อจังหวัด หรือประเภทอาหาร ผู้เรียกใช้ต้องถามซ้ำเอง |
| `GET /v1/restaurants?page=1&limit=5000` | ได้ **400** `{"statusCode":400,"message":"ข้อมูลที่ส่งมาไม่ถูกต้อง","errors":[{"field":"limit","message":"limit ต้องไม่เกิน 100 รายการต่อหน้า"}]}` — บอกฟิลด์และสาเหตุให้แก้เองได้ |

### ข้อ 1.2 ตารางเทียบคำสั่ง Prisma กับ SQL ที่ฐานข้อมูลได้รับ (PostgreSQL)

| เขียนผ่าน Prisma | คำสั่งที่ฐานข้อมูลได้รับ (โดยสรุป) |
| --- | --- |
| `findUnique({ where: { id } })` | `SELECT ... FROM "public"."restaurants" WHERE ("id" = $1 AND 1=1) LIMIT $2 OFFSET $3` |
| `findMany({ where: { districtId: 42 } })` | `SELECT ... FROM "public"."restaurants" WHERE "districtId" = $1` |
| `findMany({ orderBy: { id: "asc" }, skip: 20, take: 20 })` | `SELECT ... ORDER BY "id" ASC LIMIT $1 OFFSET $2` |
| `count({ where })` | `SELECT COUNT(*) AS "_count$_all" FROM (SELECT "id" FROM ... WHERE ... OFFSET $1) AS "sub"` |
| `where: { nameTh: { startsWith: "ครัว" } }` | `WHERE "nameTh"::text LIKE ($1 \|\| '%')` params `["ครัว"]` (จาก log จริง) |
| `where: { nameTh: { contains: "กาแฟ" } }` | `WHERE "nameTh"::text LIKE $1` params `["%กาแฟ%"]` |
| `where: { foodTypes: { some: { foodType: { name: "Seafood" } } } }` | `WHERE EXISTS(SELECT "t0"."restaurantId" FROM "restaurant_food_types" AS "t0" LEFT JOIN "food_types" AS "j1" ... WHERE "j1"."name" = $1 AND ...)` |

> เปิด log จริงด้วย `PRISMA_LOG=query bun run start` — Prisma 7 ที่ใช้ adapter pg ส่ง `$1` และใส่ schema `"public"` นำหน้าชื่อตาราง (MySQL จะเป็น `?` และ backtick)

### ข้อ 2.4 ตรวจว่าผลลัพธ์ไม่มีแถวซ้ำ (ประเภทอาหาร `IN ('Thai Food', 'Seafood')`)

| คำสั่ง | จำนวนแถวที่ได้จริง | ตัวเลขนี้คือจำนวนอะไร |
| --- | ---: | --- |
| วิธีเชื่อมตาราง (`JOIN` + `WHERE f.name IN ('Thai Food','Seafood')`) | **9,742** | จำนวน "คู่" (ร้าน × ประเภทอาหาร) ที่ตรงเงื่อนไข ร้านที่มีทั้งสองประเภทถูกนับ 2 ครั้ง |
| วิธีเงื่อนไขแบบมีอยู่จริง (`WHERE EXISTS (...)`) | **8,090** | จำนวน "ร้าน" ที่ตรงเงื่อนไขอย่างน้อยหนึ่งประเภท (ร้านละ 1 แถวเสมอ) |

**ตัวเลขที่ใช้คำนวณจำนวนหน้าคือ 8,090** (วิธี EXISTS) เพราะหน้าจอแสดงรายการร้าน ไม่ใช่รายการคู่
การนำ 9,742 ไปคำนวณจะทำให้หน้าแรกได้ร้านซ้ำ ไม่ครบ 20 ร้าน และหน้าท้าย ๆ ว่างเปล่า
(โค้ดที่ใช้: `where: { foodTypes: { some: { foodType: { name: foodType } } } }` — `some` แปลเป็น `EXISTS`)

### ข้อ 2.5 ร้านที่เคยได้รางวัล (ผลจริงจากฐานข้อมูล)

| เงื่อนไข | ความหมาย | จำนวนร้าน |
| --- | --- | ---: |
| `michelinAwards: { some: {} }` | เคยได้รางวัลอย่างน้อยหนึ่งปี | 29 |
| `michelinAwards: { some: { year: 2025 } }` | ได้รางวัลในปี 2025 | 23 |
| `michelinAwards: { none: {} }` | ไม่เคยได้รางวัลเลย | 13,003 |

29 + 13,003 = 13,032 ตรงกับจำนวนร้านทั้งหมด

### ข้อ 3.2 เขียนคำสั่งเอง (`$queryRaw`) กับเขียนผ่าน ORM (`contains`)

ตารางเทียบ (กรอกตามงานนี้):

| หัวข้อเทียบ | เขียนคำสั่งเอง (`$queryRaw`) | เขียนผ่าน ORM (`contains`) |
| --- | --- | --- |
| ความยาวของโค้ด | ยาวกว่า ต้องระบุชื่อคอลัมน์และเขียน SQL เอง | สั้นกว่า ระบุเฉพาะที่ต้องการ |
| การตรวจชนิดตอนแปลภาษา | ไม่มี ต้องประกาศชนิดผลลัพธ์เอง (`$queryRaw<{ id: number; nameTh: string }[]>`) | มี ชนิดมาจาก `schema.prisma` |
| เมื่อเปลี่ยนชื่อคอลัมน์ใน schema | คำสั่งพังตอนรัน ไม่มีใครเตือน | ตัวแปลภาษาเตือนทันที |
| ความสามารถเฉพาะของฐานข้อมูล | ใช้ได้ทั้งหมด (เช่น `STRPOS` / `POSITION`) | ใช้ได้เฉพาะที่ Prisma รองรับ |
| การย้ายไปฐานข้อมูลอื่น | ต้องแก้คำสั่งเอง | ส่วนใหญ่ไม่ต้องแก้ |

ผลการทดลองจริง (`GET /v1/restaurants/search/raw?q=...` เทียบ `/search/orm?q=...`):

| คำค้น | raw (`STRPOS > 0`) | ORM (`contains`) | สังเกต |
| --- | ---: | ---: | --- |
| `ครัว` (ไทย) | 20 (เต็ม `LIMIT 20`) | 20 | ผลชุดเดียวกันทุก id |
| `aim` | 0 | 0 | pgrust แยกตัวพิมพ์ทั้งสองแบบ |
| `AIM` | 4 | 4 | เจอ `AIM Phuket` และชื่ออื่นที่มี `AIM` |
| `Phuket` | 20 (เต็ม limit) | 20 | ตัวพิมพ์ตรงกัน |
| `97%` | 1 | 1 | มี `%` ในคำค้น — ต้อง escape ไม่ให้เป็นไวลด์การ์ด |
| `%` | 3 | 3 | เฉพาะชื่อที่มีเครื่องหมาย `%` จริง |
| `_` | 4 | 4 | เฉพาะชื่อที่มีขีดล่าง `_` จริง |

**คำตอบตามใบงาน (MySQL):** `utf8mb4_unicode_ci` ไม่แยกตัวพิมพ์ → ORM `contains: 'aim'` จะเจอ `AIM Phuket` ส่วน raw ที่ใช้ `BINARY` จะได้ 0 แถว จึงไม่เท่ากัน
**บน pgrust:** ทั้งสองเท่ากันเพราะ `UTF8` แยกตัวพิมพ์ (ดูข้อจำกัดด้านบน) — คำค้นภาษาไทยได้ผลเหมือนกันทั้งสองวิธี

> **อักขระพิเศษของ `LIKE`:** Prisma ส่ง `contains` / `startsWith` เป็น `LIKE` โดยไม่ escape `%` `_` `\` ให้เอง
> ถ้าไม่จัดการ คำค้น `%` จะกลายเป็น "ตรงทุกชื่อ" (ORM ตอบ 20 แถว ขณะที่ raw ตอบ 3) และ `9_%` จะไปเจอ `995 Roasted Duck`
> งานนี้จึงมี `escapeLike()` ใน `restaurants.service.ts` แทน `\` นำหน้าอักขระพิเศษก่อนส่งให้ Prisma (ทั้ง `q` ของ `findAll` และ `searchOrm`)
> แล้วจึงได้ผลชุดเดียวกับ `STRPOS` — มีเทสต์เทียบ raw/orm ด้วยคำค้น `97%`, `%`, `_` และเทสต์ `q=97%` / `q=9_%` ของ `findAll`

### ข้อ 3.3 เทียบงานตอนที่ 1–2 (รูปคำสั่งของ PostgreSQL)

| งาน | เขียนผ่าน ORM | เขียนเองโดยสรุป |
| --- | --- | --- |
| อ่านร้านเดียว | `findUnique({ where: { id } })` | `SELECT ... FROM restaurants WHERE id = $1 LIMIT 1` |
| อ่านพร้อมอำเภอ จังหวัด ภาค | `include` ซ้อนสามชั้น | `JOIN districts JOIN provinces JOIN regions` |
| คัดกรองตามจังหวัด | `where: { district: { province: { name } } }` | `JOIN districts JOIN provinces WHERE provinces.name = $1` |
| คัดกรองตามประเภทอาหาร | `foodTypes: { some: { ... } }` | `WHERE EXISTS (SELECT 1 FROM restaurant_food_types ...)` |
| นับจำนวนแถวลูก | `_count: { select: { michelinAwards: true } }` | `LEFT JOIN ... GROUP BY` (หรือคำสั่งซ้อนนับ) |
| นับจำนวนรวม | `count({ where })` | `SELECT COUNT(*) FROM restaurants WHERE ...` |

### ข้อ 3.4 ความปลอดภัย

| รูปแบบ | ค่าถูกแยกจากคำสั่งหรือไม่ | ใช้ได้หรือไม่ |
| --- | --- | --- |
| `$queryRaw` แบบสตริงเทมเพลต `${keyword}` | แยก — Prisma แปลงเป็น `$1` | ใช้ได้ (ใช้ใน `searchRaw`) |
| `$queryRawUnsafe` ต่อข้อความเอง | ไม่แยก ค่ากลายเป็นส่วนหนึ่งของคำสั่ง | ห้ามใช้ |
| เขียนผ่าน ORM | แยกเสมอ | ใช้ได้ |

### ข้อ 4.5 ตารางผลการทดสอบที่ต้องได้ (ผลจริงบนเครื่องนี้)

| คำขอ | รหัส | ผลที่ได้จริง |
| --- | ---: | --- |
| หน้าแรก `?page=1&limit=20` | 200 | `data` 20 รายการ, `meta: { page:1, limit:20, total:13032, totalPages:652 }` |
| `province=เชียงใหม่` | 200 | `total: 651` (ตรงกับที่ใบงานระบุ) |
| `foodType=Seafood` | 200 | `total: 1970` |
| `province=ภูเก็ต` และ `foodType=Seafood` | 200 | `total: 53` ทุกรายการเป็นภูเก็ตและมี Seafood |
| `q=ครัว` | 200 | `total: 873` ทุกชื่อขึ้นต้นด้วย "ครัว" (`startsWith`) |
| `michelinOnly=true` | 200 | `total: 29` (ตรงกับที่ใบงานระบุ), `michelinCount > 0` ทุกแถว |
| ร้านรหัส `1` | 200 | `district: "เมืองภูเก็ต"`, `province: "ภูเก็ต"`, `region: "ภาคใต้"` เป็นชื่อ ไม่มีอ็อบเจกต์ซ้อน |
| `page=99999&limit=20` | 200 | `data: []`, `meta: { page:99999, limit:20, total:13032, totalPages:652 }` |
| `limit=5000` | 400 | `errors: [{ field:"limit", message:"limit ต้องไม่เกิน 100 รายการต่อหน้า" }]` |
| `province=ไม่มีจังหวัดนี้` | 200 | `data: []`, `meta: { page:1, limit:20, total:0, totalPages:0 }` (ไม่ใช่ 404) |
| `michelinOnly=yes` | 400 | `errors: [{ field:"michelinOnly", message:"michelinOnly ต้องเป็น true หรือ false" }]` |
| ร้านรหัส `999999` | 404 | `message: "ไม่พบร้านอาหารรหัส 999999"` |
| ร้านรหัส `abc` | 400 | `errors: [{ field:"id", message:"id ต้องเป็นจำนวนเต็ม" }]` |

### ข้อ 1.6 ตอบคำขอลบจังหวัดที่ยังมีอำเภออยู่

`src/common/error-handler.ts` แปลรหัส Prisma `P2003` เป็น **409 Conflict**
`{"statusCode":409,"message":"ลบไม่ได้เพราะมีข้อมูลอื่นอ้างถึงอยู่","errors":[{"field":"id","message":"ยังมีข้อมูลในตารางอื่นอ้างถึงแถวนี้"}]}`
และเพิ่มเส้นทางตัวอย่าง `DELETE /v1/provinces/:id` — ลบจังหวัด 1 ไม่สำเร็จ (77 จังหวัดยังอยู่ครบ) เพราะ `onDelete: Restrict` ที่ฐานข้อมูล
(Prisma ส่ง `P2003` มาให้ชั้นแอป ไม่ใช่ 500)

---

## โจทย์ปฏิบัติการตอนที่ 6

### 6.1 แบบฝึกเติมโค้ด (คำตอบ)

| ข้อ | ช่องว่าง | เหตุผล |
| --- | --- | --- |
| 1 | `include` และ `foodType` | ช่องแรกขอประเภทอาหารมาพร้อมร้าน ช่องที่สองเดินจากตารางเชื่อมไปตารางปลายทาง (`foodTypes: { select: { foodType: { select: { name: true } } } }`) |
| 2 | `some` | คัดกรองร้านที่มีแถวลูกตรงอย่างน้อยหนึ่งแถว ไม่ทำร้านซ้ำ |
| 3 | `@@unique` | `@@unique([provinceId, name])` กันชื่ออำเภอซ้ำภายในจังหวัดเดียวกัน |
| 4 | `some` | `michelinAwards: { some: {} }` = มีรางวัลอย่างน้อยหนึ่งปี |

### 6.2 `GET /v1/regions/:name/restaurants`

- เดินความสัมพันธ์สามชั้น `district.province.region.name` + กรอง `foodTypes.some` ได้ตามต้องการ
- ผลจริง: `ภาคใต้` → `total: 2403` `totalPages` (limit 5) 481; ใส่ `foodType=Seafood` → `total: 635`
- `meta` ส่ง `region` กลับไปด้วย; โครงสร้างรายการใช้ `select` เดียวกับ 4.2 (ไม่ดึงทุกคอลัมน์)

### 6.3 `GET /v1/provinces/summary`

- นับจากฝั่งจังหวัดด้วย `_count` ของฝั่งลูก (`districts → _count.restaurants`) แล้วรวมยอดในโปรแกรม
  เพราะ Prisma นับความสัมพันธ์ซ้อนข้ามสองชั้นโดยตรงไม่ได้ — จำนวนแถวที่ดึงมาจาก DB คือ 599 อำเภอ ไม่ใช่ 13,032 ร้าน
- เรียงมาก → น้อย: ประจวบคีรีขันธ์ 1,020 · กรุงเทพมหานคร 1,001 · เชียงใหม่ 651 · ... · อ่างทอง 12 · อำนาจเจริญ 12
- 77 จังหวัด ผลรวมทั้งหมด 13,032 ตรงกับจำนวนร้าน

### 6.4 `GET /v1/restaurants/michelin`

- `where: { michelinAwards: { some: {} } }` และ `select` รายการ `awards` (`year`, `level`) เรียงปี
- ผลจริง: 29 ร้าน (พระนครศรีอยุธยา 25, เชียงใหม่ 2, อุบลราชธานี 2) — ตัวอย่าง `โอโภชนา` มี 3 รางวัลปี 2023–2025 ระดับ Bib Gourmand
- ระดับรางวัลในข้อมูล: Bib Gourmand 77 แถว, Selected 1 แถว, `null` 6 แถว (ร้านเดียวในข้อมูลมี `MICHELIN_DATA` เป็นปีล้วน)

### 6.5 โจทย์ท้าทาย: เพิ่มช่องทางติดต่อเข้าตารางที่มีข้อมูลแล้ว

#### 1) Migration `add_restaurant_contacts`

```sql
ALTER TABLE "restaurants" ADD COLUMN "instagram" VARCHAR(255),
ADD COLUMN "line" VARCHAR(255),
ADD COLUMN "tiktok" VARCHAR(255),
ADD COLUMN "youtube" VARCHAR(255);
```

**คำอธิบายหนึ่งย่อหน้า (ความปลอดภัย):** Migration นี้อยู่ในกลุ่ม "เพิ่มคอลัมน์ที่ว่างได้ (ADD COLUMN ... NULL)"
ตามตารางการเปลี่ยนโครงสร้างที่ปลอดภัยในใบงานที่ 4 (`migrations/20261214000002_add_isbn_and_stock.sql`)
คือฐานข้อมูลเพียงแก้ข้อมูลพจนานุกรมของตาราง (metadata) ไม่ต้องเขียนแถวเดิมทั้งหมดใหม่ แถวเดิม 13,032 แถวจะได้ค่า `NULL`
ในสี่คอลัมน์ใหม่โดยอัตโนมัติ ข้อมูลเดิมทุกคอลัมน์ไม่ถูกแตะและย้อนกลับได้ด้วย `DROP COLUMN` ถ้าประกาศเป็นห้ามว่าง (`NOT NULL`)
โดยไม่มี `DEFAULT` ฐานข้อมูลจะปฏิเสธทันที เพราะแถวเดิม 13,032 แถวไม่มีค่าให้กับคอลัมน์ใหม่ (คล้ายกรณี `stock NOT NULL` ในงานที่ 4
ที่ต้องมี `DEFAULT 0` ก่อน) และถ้าเติม `NOT NULL DEFAULT ''` แม้จะผ่านได้แต่ก็เป็นการใส่ค่าเทียมให้ข้อมูลทุกแถว
และต้องพิจารณา lock ของ `ALTER TABLE` ในช่วงที่แตะตาราง (เช่นเดียวกับข้อควรระวังเรื่องตารางที่มีข้อมูลในงานที่ 4)

#### 2) `prisma/seed-contacts.ts`

- อ่าน `prisma/restaurants-contacts.json` (314 ร้าน) แล้วเรียก `updateMany({ where: { tatPlaceId }, data: { ...ช่องที่มีค่า } })`
- **ไม่สร้างแถวใหม่** (`create`/`upsert` ไม่ถูกเรียก) และ **ไม่แตะคอลัมน์อื่น** (ใน `data` มีเฉพาะ 4 ช่องทางที่มีค่า)
- รันซ้ำได้ (เขียนค่าเดิมทับ) — ผลจริง: อัปเดต 314 ร้าน, แถวก่อน/หลัง `13032 / 13032`
- การล้างค่าต้นฉบับ (`"1644cafe "`, `"-"`, ช่องว่างหน้า/หลัง) ทำในขั้น `transform-restaurants.ts`:
  `instagram` 188 · `line` 133 · `tiktok` 56 · `youtube` 3 · มีอย่างน้อยหนึ่งช่องทาง 314

#### 3) `findOne` คืน 4 ช่องทาง โดย `findAll` ไม่เปลี่ยนรูป

- `findOne` ใช้ `include` ของ `district` ทำให้ได้ทุกคอลัมน์ของร้านรวมถึง `instagram`, `line`, `tiktok`, `youtube`
  และยังคงแบน `district`/`province`/`region` เป็นชื่อ
- `findAll` ใช้ `select` แบบระบุชื่อคอลัมน์ (whitelist) จึงไม่ดึง 4 คอลัมน์ใหม่เข้าคำตอบ — รูปแบบ JSON เดิมทุกคีย์
  (`id, nameTh, nameEn, district, province, foodTypes, michelinCount`)
- ทดสอบยืนยันทั้งสองข้อใน `test/restaurants.test.ts`

#### 4) ตัวกรอง `GET /v1/restaurants?hasInstagram=true`

กฎ Zod ใน `restaurant.schema.ts` (ข้อความ error ตรงใบงาน):

```ts
hasInstagram: z
  .enum(['true', 'false'], { error: 'hasInstagram ต้องเป็น true หรือ false' })
  .default('false')
  .transform((v) => v === 'true'),
```

`buildWhere` เพิ่ม `...(hasInstagram ? { instagram: { not: null } } : {})`

#### 5) บันทึกคำสั่ง SQL ที่ตัวกรองส่งไปจริง (`PRISMA_LOG=query`)

```sql
-- count
SELECT COUNT(*) AS "_count$_all"
FROM (SELECT "public"."restaurants"."id" FROM "public"."restaurants"
      WHERE "public"."restaurants"."instagram" IS NOT NULL OFFSET $1) AS "sub";
-- params: ["0"]

-- findMany (ย่อส่วน LEFT JOIN ที่ใช้คำนวณ _count Michelin)
SELECT "public"."restaurants"."id", "public"."restaurants"."nameTh",
       "public"."restaurants"."nameEn", "public"."restaurants"."districtId",
       COALESCE("aggr_selection_0_MichelinAward"."_aggr_count_michelinAwards", 0) AS "_aggr_count_michelinAwards"
FROM "public"."restaurants"
LEFT JOIN (SELECT "public"."michelin_awards"."restaurantId", COUNT(*) AS "_aggr_count_michelinAwards"
           FROM "public"."michelin_awards" WHERE 1=1
           GROUP BY "public"."michelin_awards"."restaurantId") AS "aggr_selection_0_MichelinAward"
  ON ("public"."restaurants"."id" = "aggr_selection_0_MichelinAward"."restaurantId")
WHERE "public"."restaurants"."instagram" IS NOT NULL
ORDER BY "public"."restaurants"."id" ASC
LIMIT $1 OFFSET $2;
-- params: ["20","0"]
```

#### เกณฑ์ตรวจด้วยตนเอง (ผลจริง)

| เกณฑ์ | ผลที่ได้ |
| --- | --- |
| 1. จำนวนแถว `restaurants` ก่อน/หลัง Migration และ seed contacts | **13,032 → 13,032** (เท่าเดิม) |
| 2. `instagram IS NOT NULL` = 188, มีอย่างน้อยหนึ่งช่องทาง = 314 | **188 / 314** ครบถ้วน |
| 3. คำขอเดิมของตอนที่ 4 ทั้ง 13 คำขอ | รหัสและผลเหมือนเดิมทุกคำขอ (ทดสอบซ้ำใน `bun test` 22 เคส + `demo.sh`) |
| ตัวกรอง `?hasInstagram=true` | 200 `total: 188`, `data` 20 รายการ; `hasInstagram=yes` → 400 ตามข้อความ Zod |
| `findAll` ไม่มีคีย์ช่องทางติดต่อ; `findOne` มีครบ 4 ช่อง | ผ่านทั้งสองข้อ |

---

## ภาคผนวก ก · ตารางเทียบ Prisma กับ SQL (เติมคอลัมน์ SQL ตามงานนี้)

| หมวด | เขียนผ่าน Prisma | คำสั่ง SQL โดยสรุป (PostgreSQL/pgrust) |
| --- | --- | --- |
| สร้างตาราง | `model` กับ `@relation` | `CREATE TABLE` + `ADD CONSTRAINT ... FOREIGN KEY` |
| สร้างดัชนี | `@@index([postcode])` | `CREATE INDEX "restaurants_postcode_idx" ON "restaurants"("postcode")` |
| นับจำนวนรวม | `count({ where })` | `SELECT COUNT(*) FROM ... WHERE ...` |
| แบ่งหน้า | `skip` กับ `take` | `LIMIT $1 OFFSET $2` |
| ค้นขึ้นต้นคำ | `nameTh: { startsWith: "ครัว" }` | `LIKE $1` (`'ครัว%'`) |
| ค้นกลางคำ | `nameTh: { contains: "กาแฟ" }` | `LIKE '%กาแฟ%'` |
| เขียนคำสั่งเอง | `$queryRaw` กับสตริงเทมเพลต | คำสั่งที่เขียนเอง ค่าถูกแยกเป็น `$1` |
| กันค่าซ้ำสองคอลัมน์ | `@@unique([provinceId, name])` | `CREATE UNIQUE INDEX ... (provinceId, name)` |
| ใส่ข้อมูลทีละชุด | `createMany({ data })` | `INSERT INTO ... VALUES (...), (...), ...` |
| อ่านแถวเดียว | `findUnique({ where: { id } })` | `SELECT ... WHERE id = $1 LIMIT 1` |
| คัดกรองคอลัมน์ตรง | `where: { postcode }` | `WHERE postcode = $1` |
| คัดกรองผ่านฝั่งหนึ่ง | `where: { district: { province: { name } } }` | `JOIN districts JOIN provinces WHERE provinces.name = $1` |
| คัดกรองผ่านฝั่งหลาย | `where: { foodTypes: { some: { ... } } }` | `WHERE EXISTS (SELECT 1 ...)` |
| ไม่มีแถวลูกเลย | `where: { michelinAwards: { none: {} } }` | `WHERE NOT EXISTS (SELECT 1 ...)` |
| นับแถวลูก | `_count: { select: { ... } }` | คำสั่งรวมยอดที่ `GROUP BY` |
| เรียงลำดับ | `orderBy: { id: 'asc' }` | `ORDER BY id ASC` |

---

## ผลจริงจาก demo

รัน `bash scripts/demo.sh` (เปิดเซิร์ฟเวอร์ที่พอร์ต 3000):

| กลุ่ม | คำขอ | HTTP |
| --- | --- | ---: |
| 4.5 | หน้าแรก / เชียงใหม่ / Seafood / ภูเก็ต+Seafood / q=ครัว / michelinOnly=true | 200 |
| 4.5 | ร้านรหัส 1 / ร้านรหัส 999999 | 200 / 404 |
| 4.5 | page=99999 / province ไม่มีอยู่ | 200 (data ว่าง) |
| 4.5 | limit=5000 / michelinOnly=yes / abc | 400 |
| 3.2 | search/raw + search/orm คำค้นไทย | 200 ทั้งคู่ |
| 6.2 | ภาคใต้ (+Seafood) | 200 |
| 6.3 | provinces/summary | 200 |
| 6.4 | restaurants/michelin | 200 |
| 6.5 | hasInstagram=true / hasInstagram=yes | 200 / 400 |
| 1.6 | DELETE /v1/provinces/1 | 409 |

ตัวอย่างคำตอบจริง (ย่อ):

```json
GET /v1/restaurants?foodType=Seafood&page=1&limit=20
{
  "data": [
    {
      "id": 1,
      "nameTh": "AIM Phuket",
      "nameEn": "AIM Phuket",
      "district": "เมืองภูเก็ต",
      "province": "ภูเก็ต",
      "foodTypes": ["Seafood"],
      "michelinCount": 0
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1970, "totalPages": 99 }
}
```

`bun test`: **22 pass, 0 fail, 214 expect() calls**
`tsc --noEmit`: ผ่าน (ไม่มี error)
`bun run http`: **27 ตรง, 0 ไม่ตรง** (คำขอทั้งหมดใน `requests.http` ผ่าน `scripts/run-http.ts`; เปลี่ยนพอร์ตได้ด้วย `bun run http http://localhost:3001`)

---

## ลำดับนำเสนอ (~5 นาที)

1. **(0:00–0:45) ปัญหา:** ข้อมูลร้านอาหาร 13,032 แห่งกระจายใน 7 ตาราง — เรียก `findMany` เปล่า ๆ ได้แค่ `districtId` ไม่มีชื่อจังหวัด/ประเภทอาหาร
2. **(0:45–1:45) แบบจำลองและ Migration:** 3 migration (books → 7 ตารางร้านอาหาร → 4 คอลัมน์ติดต่อ) ชี้ `onDelete: Restrict` vs `Cascade`, `@@unique([provinceId, name])`, `@@id` ตารางเชื่อม
3. **(1:45–3:00) อ่านข้ามตาราง:** สาธิต `GET /v1/restaurants?province=เชียงใหม่` (651) และ `foodType=Seafood` (1,970) อธิบาย `buildWhere` + `some` → `EXISTS` ไม่ซ้ำร้าน (เทียบ JOIN 9,742 คู่ vs EXISTS 8,090 ร้าน) และ `select` กับ `_count`
4. **(3:00–3:45) งานตอนที่ 6:** `regions/:name/restaurants`, `provinces/summary` (77 จังหวัด), `restaurants/michelin` (29 ร้าน)
5. **(3:45–4:30) 6.5 เพิ่มคอลัมน์บนตารางจริง:** nullable migration ปลอดภัยอย่างไร → `seed-contacts.ts` `updateMany` 314 ร้าน → `hasInstagram=true` (188) และ SQL ที่ส่งจริง
6. **(4:30–5:00) สรุป/ข้อจำกัด:** `22 tests ผ่าน`, ส่วนต่าง MySQL (collation) และทางเลือก raw SQL vs ORM (ความปลอดภัย `$queryRaw` เทมเพลต + การ escape `%` `_` ใน `contains`/`startsWith`)

## คำถามที่อาจถูกถาม

1. **ทำไมต้องใช้ `some` แทนการ `JOIN` ตารางเชื่อม?**
   เพราะ `JOIN` สร้างหนึ่งแถวต่อหนึ่งคู่ ร้านที่มี 2 ประเภทจะซ้ำและ `total` กลายเป็นจำนวนคู่ (9,742) `some` แปลเป็น `EXISTS` คืนร้านละแถวและนับร้าน 8,090 ร้าน
2. **`include` กับ `select` ต่างกันอย่างไร และทำไม findAll กับ findOne ใช้ไม่เหมือนกัน?**
   `include` เอาทุกคอลัมน์ของร้านมาแล้วแนบ Relation — เหมาะกับหน้ารายละเอียดที่ต้องใช้ข้อมูลครบ (รวมช่องทางติดต่อ) ส่วน `select` เลือกเฉพาะคีย์ที่หน้ารายการต้องใช้ จึงไม่ส่งข้อมูลหนัก ๆ อย่างช่องทางติดต่อหรือ highlight ในทุกแถว
3. **Migration 6.5 ปลอดภัยกับตาราง 13,032 แถวอย่างไร?**
   เป็นการเพิ่มคอลัมน์ nullable (metadata-only) แถวเดิมได้ `NULL` โดยไม่ต้อง rewrite ข้อมูลเดิม และย้อนกลับได้ ถ้าเป็น `NOT NULL` ไม่มี default ฐานข้อมูลจะปฏิเสธเพราะแถวเดิมไม่มีค่าให้
4. **`$queryRaw` ปลอดภัยจาก SQL Injection หรือไม่?**
   ปลอดภัยเมื่อใช้สตริงเทมเพลต `${keyword}` เพราะ Prisma ส่งเป็น `$1` แยกจากคำสั่ง (เห็นใน log) ห้ามต่อข้อความเองหรือใช้ `$queryRawUnsafe` กับค่าจากผู้ใช้
5. **ทำไม `GET /v1/restaurants?province=ไม่มีจังหวัดนี้` ตอบ 200 ไม่ใช่ 404?**
   เป็นการค้นหาแบบรายการ (collection) ที่ผลลัพธ์ว่าง (`data: []`, `total: 0`) ต่างจาก 404 ที่หมายถึง "ไม่พบทรัพยากรตามรหัส" เช่น `/v1/restaurants/999999`
6. **ทำไม `q=ครัว` ใช้ `startsWith` ไม่ใช้ `contains` และต่างอย่างไร?**
   `startsWith` แปลเป็น `LIKE 'ครัว%'` ใช้ดัชนี `@@index([nameTh])` ช่วยตัดช่วงได้ (ถ้าตั้ง collation/operator ที่เหมาะสม) ส่วน `contains` เป็น `LIKE '%ครัว%'` ซึ่งต้องไล่อ่านทุกแถว (อยู่นอกขอบเขตใบงานนี้)
7. **ทำไมผลของ `searchRaw` กับ `searchOrm` บน pgrust จึงเท่ากัน แต่ใบงานบอกว่าต่างกัน?**
   ใบงานใช้ MySQL collation `utf8mb4_unicode_ci` (ไม่แยกตัวพิมพ์) ทำให้ ORM เจอ `aim` แต่ raw `BINARY` ไม่เจอ ส่วน pgrust `UTF8` แยกตัวพิมพ์ทั้งสองแบบ จึงได้ 0 ทั้งคู่ — เป็นความต่างของฐานข้อมูล
8. **`seed-contacts.ts` รันซ้ำหลายครั้งจะเกิดอะไรกับข้อมูล?**
   `updateMany` เขียนค่าเดิมทับตาม `tatPlaceId` ไม่สร้างแถวใหม่ จำนวนแถวคงที่ 13,032 และคอลัมน์อื่นไม่ถูกแก้

## ข้อจำกัดของงานนี้

- ไม่ได้รันบน MySQL จริง (เครื่องไม่มี MySQL) — ค่าที่ต่างกันด้าน collation อธิบายตามทฤษฎีและวัดผลจริงบน pgrust ไว้แล้ว
- `DELETE /v1/provinces/:id` เป็นเส้นทางตัวอย่างสำหรับข้อ 1.6 เท่านั้น ไม่มีเส้นทางเขียน (POST/PATCH) ของร้านอาหารตามขอบเขตใบงาน
- ข้อมูล `prisma/restaurants.json` และ `restaurants-contacts.json` สร้างจากไฟล์ต้นฉบับด้วย `scripts/transform-restaurants.ts` (ไฟล์ต้นฉบับไม่ได้อยู่ใน repo)
- ยังไม่ได้ทำ index tuning/EXPLAIN (เป็นเนื้อหาของใบงานถัดไปตามที่ใบงานระบุ)
