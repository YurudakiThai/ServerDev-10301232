# งานที่ 4 · แบบจำลองข้อมูลและ Migration (ฉบับ ElysiaJS + Rust)

> ย้าย books-api และ **โจทย์ที่ 3 ระบบจองห้องประชุม (bookings)** จากอาเรย์ในหน่วยความจำ
> ไปเก็บใน **pgrust** (ฐานข้อมูลที่เข้ากันได้กับ PostgreSQL 18 เขียนด้วย Rust)
> โดยคงเส้นทางและรูปแบบคำตอบเดิมของใบงานที่ 3 ไว้ทั้งหมด

- **ElysiaJS 1.4 + Bun 1.4**: ต่อยอดจาก `week03-elysia` (Zod เป็นแหล่งความจริงเดียวของการตรวจที่ขอบระบบ)
- **pgrust 0.4-beta** ใน Docker (`malisper/pgrust`): PostgreSQL 18.6 ที่เขียนใหม่ด้วย Rust
- **`sqlx-cli` 0.8.6** เขียนด้วย Rust: ทำหน้าที่แทน Prisma Migrate (เขียนไฟล์ SQL ของ Migration เอง)
- **`Bun.SQL`**: client ของ PostgreSQL ที่มากับ Bun ทำหน้าที่แทน Prisma Client
- 4 Migration · 122 เคสใน `bun test` · 63 คำขอใน `requests.http` ได้รหัสสถานะตรงทุกอัน (ทั้ง `bun run http` และ rest.nvim)

> **ต่างจากใบงาน:** ใบงานกำหนด MySQL งานนี้ใช้ PostgreSQL (pgrust) แทน
> แนวคิดทุกข้อของใบงานยังครบ (Data Type, PK, UNIQUE, Migration บนตารางที่มีข้อมูล, Provider/DI, 409/404/400)
> ต่างกันแค่ภาษา SQL ในไฟล์ Migration และรหัสข้อผิดพลาดของฐานข้อมูล

---

## เทียบกับเครื่องมือในใบงาน

| แนวคิดในใบงาน | ใบงาน (NestJS + Prisma + MySQL) | งานนี้ |
| --- | --- | --- |
| ฐานข้อมูล | MySQL `utf8mb4` | pgrust (PostgreSQL 18) `UTF8` |
| ไฟล์ Migration | `prisma/migrations/<เวลา>_<ชื่อ>/migration.sql` | `migrations/<เวลา>_<ชื่อ>.sql` |
| ตารางบันทึกประวัติ | `_prisma_migrations` | `_sqlx_migrations` (เก็บ checksum ของไฟล์) |
| สร้าง Migration | `prisma migrate dev --name x` | `sqlx migrate add x` แล้วเขียน SQL เอง |
| ใช้ Migration | `prisma migrate deploy` | `sqlx migrate run` (`bun run db:migrate`) |
| ดูสถานะ / drift | `prisma migrate status` | `sqlx migrate info` (`bun run db:status`) |
| ล้างแล้วสร้างใหม่ | `prisma migrate reset` + `db seed` | `bun run db:reset` |
| upsert ใน seed | `upsert({ update: {} })` | `INSERT … ON CONFLICT (id) DO NOTHING` |
| PrismaService | `@Injectable` ที่ extends PrismaClient | `src/db/db.ts`: pool `new SQL(url)` ตัวเดียวทั้งโปรเซส |
| PrismaModule (`exports`) | `@Module({ providers, exports })` | `src/db/db.plugin.ts`: `new Elysia({ name: 'db' }).decorate('db', sql)` |
| `imports: [PrismaModule]` | ใน BooksModule | `.use(dbPlugin)` ใน routes ของแต่ละ resource |
| inject ทาง constructor | NestJS สร้างให้ | `.resolve(({ db }) => ({ books: new BooksService(db) }))` |
| `onModuleDestroy` | `$disconnect()` | `.onStop(() => sql.close())` |
| P2002 / P2025 / P2000 | รหัสของ Prisma | SQLSTATE `23505` / `RETURNING` ไม่ได้แถว / `22001` |

ข้อจำกัดสามประการในตอน 0.3 ยังเหมือนเดิม ต่างกันแค่เครื่องมือที่ใช้แก้

### อธิบายทีละชั้น: framework ชุดนี้แทนเครื่องมือในใบงานอย่างไร

> หลักการของงานนี้คือ **เก็บแนวคิดและสัญญา API ของใบงานไว้ทุกข้อ แต่สลับเครื่องมือเบื้องหลังจนหมด**
> เส้นทาง, รูปแบบ JSON `{ statusCode, message, errors[] }` และรหัสสถานะ
> 400 / 404 / 409 / 201 / 204 จึงเหมือนใบงานเดิมทุกอย่าง ส่วนข้างในเป็นอีกชุดหนึ่งดังนี้

```
Client (rest.nvim / requests.http)
  → Elysia Routes ── Zod ตรวจ body / query / params ก่อนถึง handler
    → Service (รับ db ทาง constructor)
      → Bun.SQL pool ── SQL จริง ──► pgrust (PostgreSQL 18, Docker)
เครื่องมืองานโครงสร้าง: sqlx-cli (Migration) · scripts/seed.ts · DBUI / psql
```

#### 1. Runtime และ HTTP framework: Node + NestJS → Bun + Elysia

- **Bun** แทน Node.js ทำหน้าที่สามอย่างในตัวเดียว: runtime (`bun run dev` คือ
  `bun --watch src/index.ts`), ตัวจัดการแพ็กเกจ (`bun install`) และตัวรันเทสต์ (`bun test`)
  จึงไม่ต้องมี ts-node, supertest หรือ Jest แยกอีกชุด
- **Elysia** แทน NestJS ตรงส่วน HTTP: "Controller" ของ Elysia คือ plugin ที่มี
  `prefix` ของตัวเอง เช่น `new Elysia({ prefix: '/books' })` ใน
  `src/books/books.routes.ts:20` ใช้ `.get()/.post()/.patch()/.delete()` แทน decorator
  และ handler รับค่าจาก context ตรง ๆ เช่น `({ books, body, params, query })`
- แอปประกอบจาก plugin เล็ก ๆ ใน `src/app.ts` (`createApp()`):
  เปิดเอกสาร OpenAPI, ลงทะเบียน `errorHandler` แบบ global แล้ว `.use()` แต่ละ resource —
  เทียบได้กับโครงสร้าง Module ของ NestJS โดยไม่ต้องมี DI container กลาง

#### 2. การตรวจข้อมูลที่ขอบระบบ: ValidationPipe + DTO → Zod เป็น Standard Schema

- ในใบงานต้องเขียน `ZodValidationPipe` เองแล้วผูกทีละพารามิเตอร์
  แต่ Elysia รองรับ **Standard Schema** ในตัว: ใส่ schema ใน route options ได้เลย
  เช่น `{ query: QueryBooksSchema }`, `{ body: CreateBookSchema }`, `{ params: BookIdSchema }`
  (`src/books/books.routes.ts:29,44,49`) เฟรมเวิร์กจะ `safeParse` และ coerce
  (เช่น แปลงค่า `id` จาก string เป็น number) ให้ก่อนเข้า handler
  ค่าที่หลุดจึงผ่านการตรวจและถูก strip คีย์ส่วนเกินมาแล้ว
- ชนิดข้อมูล (DTO) ไม่ได้แยกไฟล์ แต่เกิดจาก schema เดียวด้วย
  `z.infer<typeof CreateBookSchema>` (`src/books/book.schema.ts:97`)
  schema จึงเป็นแหล่งความจริงเดียวทั้งการตรวจข้อมูลและการสร้างชนิด
- ข้อความ error ภาษาไทยตั้งครั้งเดียวที่จุดเริ่มต้นด้วย `z.config(z.locales.th())`
  (`src/app.ts:12`) ส่วน `src/common/error-handler.ts` เหลือหน้าที่ "แปล" ผลการตรวจ
  ให้เป็นซอง JSON มาตรฐาน `{ statusCode, message, errors[] }` อย่างเดียว

#### 3. Provider / DI: NestJS container → Elysia plugin + `decorate` / `resolve`

| เป้าหมายในใบงาน | วิธีใน Elysia (ไฟล์จริง) |
| --- | --- |
| `PrismaService` เป็น pool เดียวใช้ร่วมทั้งแอป | `src/db/db.ts` สร้าง `new SQL(url)` ครั้งเดียวทั้งโปรเซส (export `sql`) |
| `exports` ใน `PrismaModule` | `.decorate('db', sql)` ใน `src/db/db.plugin.ts:6` |
| `imports: [PrismaModule]` ในแต่ละ Module | `.use(dbPlugin)` ใน routes ของแต่ละ resource (`books.routes.ts:21`) |
| Nest สร้าง Service ให้ทาง constructor | `.resolve(({ db }) => ({ books: new BooksService(db) }))` (`books.routes.ts:22`) |
| `onModuleDestroy` เรียก `$disconnect()` | `.onStop(() => sql.close())` (`db.plugin.ts:8`) |

ต่างกันตรง NestJS อ่านชนิดจาก constructor แล้วสร้าง object ให้อัตโนมัติ
ส่วนที่นี่เขียน `new BookingsService(db)` เอง แต่ได้เป้าหมายเดียวกัน:
pool เดียวทั้งแอป ส่งตัวปลอม (fake) เข้าแทนตอนทดสอบได้
และ `createApp()` สร้างทุกอย่างใหม่ทุกครั้งที่เรียก (`src/app.ts:19`) จึงได้ isolation แบบเดียวกับ DI container

#### 4. การจัดการข้อผิดพลาด: ExceptionFilter → `onError` แบบ global

- `src/common/error-handler.ts` ลงทะเบียน `.error({ HTTP: HttpError }).onError(...)`
  ไว้ก่อน route ทั้งหมดและ `.as('global')` (ไม่งั้นจะไม่จับ error จาก plugin ลูก)
- แปล `VALIDATION` ของเฟรมเวิร์กเป็น **400** พร้อม `errors[]` ระบุ `field` ทุกเขต
  รวม params (เช่น `GET /v1/books/abc` → `field: "id"`) แบบเดียวกับ `ZodValidationPipe` เดิม
- Service โยน `HttpError` (เช่น 404 ไม่พบรายการ) หรือใช้ `status(201, ...)` / `status(204)`
  ตรง ๆ ใน route ได้เลย ไม่ต้องพึ่งคลาส exception ของเฟรมเวิร์ก

#### 5. เอกสาร API และ typed client: Swagger → OpenAPI จาก schema เดียวกัน

- `@elysiajs/openapi` ที่เส้นทาง `/openapi` (`src/app.ts:30-49`) สร้างเอกสารจาก
  schema เดียวกับที่ใช้ตรวจข้อมูลจริง บวก `detail: { tags, summary }` ต่อเส้นทาง
  เอกสารจึงไม่เพี้ยนจากโค้ดตรวจ
- `export type App = ReturnType<typeof createApp>` (`src/app.ts:67`) ทำให้ฝั่งไคลเอนต์
  TypeScript (`@elysiajs/eden`) รู้ชนิดข้อมูลทุกเส้นทาง — แทนบทบาทของ client ที่สร้างจาก Swagger

#### 6. ชั้นฐานข้อมูล: Prisma + MySQL → Bun.SQL + pgrust (PostgreSQL)

- **PrismaService ≙ `src/db/db.ts`**: pool `new SQL(url)` ตัวเดียว
  (เทียบ `@Injectable` ที่ extends `PrismaClient`) ไม่มี `DATABASE_URL` ให้หยุดทันที
  พร้อมข้อความ `ต้องกำหนด DATABASE_URL` ห้าม `new SQL` ที่ไฟล์อื่น เพราะการเชื่อมต่อจะงอกตามจำนวนไฟล์
- **Prisma Client ≙ Bun.SQL**: ไม่มี ORM สร้าง query ให้ ต้องเขียน SQL เองใน Service
  ผ่าน tagged template เช่น ``db`SELECT ... FROM bookings ${where}` ``
  ค่าจากผู้ใช้ถูกส่งเป็นพารามิเตอร์อัตโนมัติ (กัน SQL injection)
  ส่วนชื่อคอลัมน์คงที่ในโค้ดใช้ `tx.unsafe(COLUMNS)` ได้ (`src/bookings/bookings.service.ts:58`)
  และ `INSERT/UPDATE/DELETE ... RETURNING` คืนแถวที่กระทบเลย ไม่ได้แถวแปลว่าไม่พบรายการ (≙ `P2025` → 404)
- **รหัสผิดพลาด Prisma ≙ SQLSTATE** ของ PostgreSQL แปลงที่ `src/common/db-errors.ts`:
  `23505` (unique ซ้ำ) → **409**, `22001` (ข้อความยาวเกินคอลัมน์ ≙ `P2000`) → **400**
  และ `23514` (CHECK ผิด) → **400** ที่ `bookings.service.ts:28`
  กรณี CHECK สำคัญตอน PATCH: ส่งมาแค่ `hours` แต่กฎ `startHour + hours ≤ 20`
  ต้องเห็นค่า `startHour` เดิมในตาราง ซึ่ง Zod มองไม่เห็น ฐานข้อมูลจึงเป็นด่านที่สองเสมอ
- **MySQL ≙ pgrust**: PostgreSQL 18 ที่เขียนใหม่ด้วย Rust รันใน Docker
  (`malisper/pgrust:v0.4-beta`) คุยโปรโตคอลและภาษา SQL แบบ PostgreSQL เป๊ะ
  `psql`, sqlx-cli, Bun.SQL และ DBUI จึงใช้ได้โดยไม่ต้องแก้โค้ดเชื่อมต่อ
  ต่างจาก MySQL หลัก ๆ คือชื่อคอลัมน์ camelCase ต้องใส่ `""` ทุกครั้ง
  (เช่น `"bookingCode"`) เพราะ PostgreSQL แปลงชื่อที่ไม่ใส่เครื่องหมายคำพูดเป็นตัวเล็กหมด
  และ `GENERATED BY DEFAULT AS IDENTITY` แทน `AUTO_INCREMENT`
  ส่วนราคาหนังสือใช้ `NUMERIC(10,2)` แทน `DECIMAL`
- **Prisma Migrate ≙ sqlx-cli**: เขียนไฟล์ SQL ของ Migration เองใน `migrations/`
  เรียงตามเวลา (4 ไฟล์) แล้ว `sqlx migrate run` / `info` จะบันทึกและตรวจ drift ผ่าน
  ตาราง `_sqlx_migrations` ที่เก็บ version และ checksum ของแต่ละไฟล์ (ดูคำถามข้อ 2 ด้านล่าง)
- **Prisma Seed ≙ `scripts/seed.ts`**: ใช้ `INSERT … ON CONFLICT (id) DO NOTHING`
  ใน transaction แทน `upsert({ update: {} })` รันซ้ำได้และไม่ทับข้อมูลที่มีอยู่
  ต้องมี `setval(...)` ท้าย seed เพื่อเลื่อนตัวนับ IDENTITY เพราะ PostgreSQL
  ไม่ขยับตัวนับเมื่อใส่ `id` เอง — ต่างจาก MySQL ที่ `AUTO_INCREMENT` ขยับให้เอง

#### 7. เครื่องมือรอบข้างที่เหลือ

| งานในใบงาน | งานนี้ |
| --- | --- |
| อ่าน `.env` ผ่าน `ConfigModule` | Bun อ่าน `process.env.DATABASE_URL` ตรง ๆ ใน `src/db/db.ts:3` |
| ทดสอบ e2e ด้วย supertest ยิง HTTP จริง | `bun test` เรียก `app.handle()` ภายใน ใช้ฐานแยก `books_test` (migrate ด้วย `bun run test:db`) ไม่ต้องเปิดพอร์ต |
| ส่งคำขอด้วย Postman / REST Client | `requests.http` + `bun run http` หรือ rest.nvim ใน LazyVim จาก `requests.nvim.http` ที่สร้างอัตโนมัติ (`bun run http:nvim`) ส่งจากบนลงล่างเพราะใช้ `id` จริงจาก POST ก่อนหน้า |
| ดูข้อมูลในฐาน (MySQL GUI / Prisma Studio) | **DBUI ใน LazyVim ผ่าน `psql`** ดูขั้นตอนในหัวข้อ "ดูฐานข้อมูลใน LazyVim (DBUI)" ด้านล่าง |

> **สิ่งที่ชุดนี้ยังไม่ได้แทน:** `equipments` และ `menus` ยังอยู่ในหน่วยความจำ
> (`src/equipments/*.data.ts`, `src/menus/*.data.ts`) เพราะใบงานให้ทำฝั่งฐานข้อมูลเฉพาะโจทย์เดียว
> คือ `books`/`bookings` โครงสร้าง route/schema/service เหมือนกัน เปลี่ยนแหล่งข้อมูลทีหลังได้โดยไม่แตะ route

---

## วิธีรัน (เครื่องที่ติดตั้งไว้แล้ว)

ถ้าติดตั้งตาม "ติดตั้งครั้งแรก" ด้านล่างไปแล้ว ทั้ง pgrust, Migration และ seed ก็พร้อมอยู่แล้ว
เหลือแค่เปิดฐานข้อมูลกับเซิร์ฟเวอร์

**1. เปิด pgrust**

```bash
docker start books-pgrust
```

ถ้ามันรันอยู่แล้ว คำสั่งนี้ไม่ทำอะไร ส่วนหลังรีบูตเครื่องต้องสั่งใหม่ทุกครั้ง

**2. เปิดเซิร์ฟเวอร์ (Terminal หน้าต่างที่ 1)**

```bash
cd week04-elysia
bun run dev
```

จะขึ้น `🦊 Elysia is running at http://localhost:3000` ปล่อยหน้าต่างนี้ทิ้งไว้

**3. ส่งคำขอ (Terminal หน้าต่างที่ 2) เลือกได้ 2 ทาง**

ก) LazyVim

```bash
nvim requests.nvim.http
```

- วางเคอร์เซอร์ที่บรรทัด `GET` / `POST` แล้วกด `<leader>Rr` (Space → R → r)
- ส่ง**จากบนลงล่าง** เพราะคำขอข้างล่างใช้ id จาก POST ข้างบน
- ผลจะเปิดในหน้าต่างข้าง ๆ ถ้าปิดไปแล้ว กด `<leader>Ro` เปิดใหม่

ข) ยิงทุกคำขอในครั้งเดียว

```bash
bun run http
```

ควรได้ `63 ตรง, 0 ไม่ตรง` (equipments/menus ยังอยู่ในหน่วยความจำ ถ้าจะรันซ้ำให้รีสตาร์ตเซิร์ฟเวอร์ก่อน)

**คำสั่งอื่นที่ใช้บ่อย**

| คำสั่ง | ใช้เมื่อ |
| --- | --- |
| `bun test` | รันชุดทดสอบ (ไม่ต้องเปิดเซิร์ฟเวอร์) ควรได้ 122 pass |
| `bun run db:status` | ดูว่า Migration ทั้ง 4 ไฟล์ติดตั้งแล้ว |
| `bun run db:reset` | ล้างข้อมูลกลับเป็น 10 รายการตั้งต้น (**ลบข้อมูลที่เพิ่มเองทั้งหมด**) |
| `Ctrl+C` แล้ว `bun run dev` | สาธิตว่ารีสตาร์ตแล้วข้อมูลยังอยู่ |

### ดูฐานข้อมูลใน LazyVim (DBUI) — เชื่อมต่อ pgrust

**ทำไมใช้ได้เลยโดยไม่ต้องติดตั้งอะไรเพิ่ม:**
LazyVim extra `lang.sql` มี vim-dadbod-ui อยู่แล้ว และ pgrust คุยโปรโตคอล PostgreSQL
ได้เป๊ะตามต้นฉบับ ดังนั้น dadbod เห็น URL ขึ้นต้น `postgres://` ก็จะใช้ `psql`
ที่มีในเครื่องเชื่อมต่อให้เอง — ไม่ต้องมี driver เฉพาะ pgrust
การเชื่อมต่อ `books_db` และ `books_test` ถูกบันทึกไว้แล้วใน
`~/.local/share/nvim/dadbod_ui/connections.json` (อยู่นอก repo จึงไม่ปนกับไฟล์ที่ commit)

**เงื่อนไขก่อนเปิด DBUI — ต้องเปิด container ก่อนเสมอ** (หลังรีบูตเครื่อง pgrust จะหยุดอยู่):

```bash
docker start books-pgrust
docker ps   # ต้องเห็น books-pgrust ขึ้น Up ที่ 127.0.0.1:5432
```

**ขั้นตอนใช้งาน:**

1. เปิด `nvim` แล้วกด `<leader>D` (หรือ `:DBUIToggle`)
2. เลือก `books_db` แล้วกด `Enter` จะเห็นตาราง `books`, `bookings` และ `_sqlx_migrations`
3. กด `Enter` ที่ชื่อตาราง แล้วเลือก `List` เพื่อดูข้อมูล หรือ `Columns` / `Indexes` / `Constraints`
   เพื่อดู UNIQUE และ CHECK ที่สร้างจาก Migration
4. เขียน SQL เอง: `Enter` ที่ `New query` พิมพ์ เช่น `SELECT * FROM bookings;` แล้วกด `<leader>S` เพื่อรัน
   (ชื่อคอลัมน์ camelCase ต้องใส่ `""` เช่น `"bookingCode"`)

**ตรวจการเชื่อมต่อก่อนเปิด DBUI (ไม่บังคับ แต่เช็กได้เร็ว):**

```bash
psql postgres://books_dev:local_dev_pass@127.0.0.1:5432/books_db -c '\dt'
```

ต้องเห็นตาราง `books`, `bookings`, `_sqlx_migrations` ถ้าได้
`connection refused` แปลว่า container ยังไม่ `Up` ให้กลับไป `docker start` ตามด้านบน

**ถ้าเครื่องใหม่ยังไม่มีการเชื่อมต่อ** ให้กด `A` ในหน้า DBUI แล้วใส่ชื่อและ URL ดังนี้
DBUI จะบันทึกกลับลง `connections.json` ให้เอง เปิดครั้งต่อไปไม่ต้องใส่ซ้ำ:

| ชื่อที่ตั้งใน DBUI | URL |
| --- | --- |
| `books_db` | `postgres://books_dev:local_dev_pass@127.0.0.1:5432/books_db` |
| `books_test` | `postgres://books_dev:local_dev_pass@127.0.0.1:5432/books_test` |

### ดูข้อมูลด้วย psql

```bash
psql postgres://books_dev:local_dev_pass@127.0.0.1:5432/books_db
```

แล้วพิมพ์ `SELECT * FROM bookings;` ดูตารางด้วย `\dt` ดูโครงสร้างด้วย `\d bookings` ออกด้วย `\q`

**ถ้าเจอปัญหา**

| อาการ | วิธีแก้ |
| --- | --- |
| `port 3000 in use` | ใช้ `PORT=3001 bun run dev` แล้วแก้บรรทัด `@host` ในไฟล์ `.http` เป็นพอร์ต 3001 ด้วย |
| ต่อฐานข้อมูลไม่ได้ | เช็กด้วย `docker ps` ว่า `books-pgrust` ขึ้น `Up` ไหม ถ้าไม่ขึ้น สั่ง `docker start books-pgrust` |
| `database "books_db" does not exist` หลัง `db:reset` | บัญชีไม่มีสิทธิ์สร้างฐาน: `docker exec books-pgrust psql -U postgres -c "ALTER ROLE books_dev CREATEDB"` แล้ว `bun run db:reset` ใหม่ |
| `database "books_db" is being accessed by other users` ตอน `db:reset` | เซิร์ฟเวอร์ `bun run dev` (หรือ DBUI/psql) เปิดค้างและถือ connection pool ไว้ PostgreSQL จึงลบฐานไม่ได้ — สคริปต์แก้ด้วย `sqlx database reset -y --force` แล้ว (ตัด connection ทิ้งก่อนลบ, เซิร์ฟเวอร์ที่เปิดอยู่จะต่อใหม่เองเมื่อมีคำขอ) หรือกด `Ctrl+C` ปิดเซิร์ฟเวอร์ก่อนแล้วค่อย reset |
| ไบนารี pgrust จาก tarball segfault ตอนเริ่ม | ไบนารีรองรับ glibc ของ Debian 12 / Ubuntu 22.04 แต่ Arch ใหม่กว่า จึงใช้ Docker image แทน |

---

## ติดตั้งครั้งแรก

```bash
# 1) ฐานข้อมูล pgrust (ครั้งแรกครั้งเดียว)
docker run -d --name books-pgrust -p 127.0.0.1:5432:5432 \
  -e POSTGRES_PASSWORD=root_dev_pass -v books-pgrust-data:/var/lib/postgresql/data \
  malisper/pgrust:v0.4-beta

# บัญชีพัฒนา: เป็นเจ้าของฐานทั้งสอง และสร้างฐานได้ (sqlx database reset ต้องลบแล้วสร้างใหม่)
docker exec -i books-pgrust psql -U postgres <<'SQL'
CREATE ROLE books_dev LOGIN CREATEDB PASSWORD 'local_dev_pass';
CREATE DATABASE books_db   OWNER books_dev ENCODING 'UTF8';
CREATE DATABASE books_test OWNER books_dev ENCODING 'UTF8';
SQL

# 2) เครื่องมือ (ตรึงรุ่นตามหลักของใบงานข้อ 0.5)
cargo install sqlx-cli --version 0.8.6 --no-default-features --features postgres,rustls --locked
bun install
cp .env.example .env          # แล้วใส่รหัสผ่านของ books_dev

# 3) โครงสร้าง + ข้อมูลตั้งต้น
bun run db:migrate            # ใช้ Migration ทั้ง 4 ไฟล์
bun run seed                  # books 10 + bookings 10 (รันซ้ำได้)

# 4) ใช้งาน
bun run dev                   # http://localhost:3000  (เอกสาร: /openapi)
bun run test:db && bun test   # ฐานทดสอบ books_test แยกจากฐานพัฒนา
bun run http                  # ส่งทุกคำขอใน requests.http แล้วเทียบรหัสสถานะ (ต้องเปิดเซิร์ฟเวอร์ก่อน)
```

| คำสั่ง | ทำอะไร |
| --- | --- |
| `bun run db:status` | ดูว่า Migration ไหนติดตั้งแล้ว และไฟล์ที่เคยรันถูกแก้หรือไม่ (drift) |
| `bun run db:reset` | **ลบข้อมูลทั้งหมด** ใช้ Migration ใหม่ แล้ว seed (ใช้กับฐานพัฒนาเท่านั้น) |
| `bun run http:nvim` | สร้าง `requests.nvim.http` ใหม่จาก `requests.http` |

### ส่งคำขอด้วยมือ

- **VS Code (REST Client):** เปิด `requests.http` แล้วกด "Send Request" **จากบนลงล่าง**
  เพราะคำขอที่ใช้ `{{createBook...}}` / `{{createBooking...}}` อ้าง id จริงจาก POST ก่อนหน้า
- **LazyVim (rest.nvim):** เปิด `requests.nvim.http` วางเคอร์เซอร์ในคำขอแล้วกด `<leader>Rr`
  (`<leader>Ro` เปิดผล) rest.nvim ไม่รองรับ `{{name.response.body.$.id}}` ไฟล์นี้จึงเก็บ id
  ไว้ด้วย Lua handler (`client.global.set`) แทน **อย่าแก้ไฟล์นี้ตรง ๆ** ให้แก้ `requests.http` แล้ว `bun run http:nvim`

---

## โครงสร้าง

```
week04-elysia/
├── migrations/                       แหล่งความจริงของโครงสร้างตาราง (ขึ้น git ทุกไฟล์)
│   ├── …0001_create_books_table.sql      ตอน 2.4
│   ├── …0002_add_isbn_and_stock.sql      ตอน 4.3 เพิ่มคอลัมน์ให้ตารางที่มีข้อมูล
│   ├── …0003_create_bookings_table.sql   โจทย์ที่ 3 + CHECK ของเวลา
│   └── …0004_add_booking_code.sql        โจทย์ที่ 3 เพิ่ม bookingCode ห้ามซ้ำ
├── scripts/
│   ├── seed.ts                       ข้อมูลตั้งต้น ON CONFLICT DO NOTHING ใน transaction
│   ├── run-http.ts                   ตัวส่งคำขอใน .http และตรวจรหัสสถานะ
│   └── make-nvim-http.ts             แปลง requests.http → requests.nvim.http
├── src/
│   ├── db/db.ts                      pool เดียว (≙ PrismaService)
│   ├── db/db.plugin.ts               plugin ที่ decorate `db` (≙ PrismaModule)
│   ├── common/db-errors.ts           แปลง SQLSTATE ของ PostgreSQL → 409 / 400
│   ├── common/error-handler.ts       ซอง JSON { statusCode, message, errors[] }
│   ├── books/                        ตัวอย่างรวมของใบงาน (pgrust)
│   ├── bookings/                     โจทย์ที่ 3 (pgrust)
│   └── equipments/, menus/           ยังอยู่ในหน่วยความจำ (ใบงานให้ทำโจทย์เดียว)
├── test/                             bun test ผ่าน app.handle() ไม่ต้องเปิดพอร์ต
├── requests.http                     VS Code REST Client
├── requests.nvim.http                rest.nvim (สร้างอัตโนมัติ)
├── .env.example                      ไม่มีรหัสจริง (.env และ .env.test อยู่ใน .gitignore)
```

### การแบ่งหน้าที่

| ชั้น | หน้าที่ | ห้ามทำ |
| --- | --- | --- |
| Zod Schema | ตรวจรูปแบบคำขอที่ขอบระบบ (ชนิด ความยาว ช่วงค่า กฎข้ามฟิลด์ในคำขอเดียว) | ตรวจค่าซ้ำ เพราะไม่เห็นข้อมูลทั้งตาราง |
| Routes | ผูก schema กับเส้นทาง แล้วส่งต่อให้ Service | คำนวณหรือเขียน SQL |
| Service | เขียน SQL ผ่าน `db` ที่รับทาง constructor และแปลงผลเป็นรูปแบบของ API | สร้างการเชื่อมต่อเอง |
| pgrust | PK, UNIQUE, NOT NULL, ความยาวคอลัมน์, CHECK | ไม่มี ข้อบังคับในฐานคือชั้นสุดท้าย |

---

## แบบจำลองข้อมูล

> PostgreSQL แปลงชื่อที่ไม่ได้ใส่ `""` เป็นตัวเล็กทั้งหมด คอลัมน์ camelCase (`"createdAt"`, `"bookedBy"`)
> จึงต้องใส่ `""` ทุกครั้งใน SQL เพื่อให้ชื่อใน JSON ตรงกับสัญญา API เดิม

### books (ตอน 1.6 + 4.3)

| คอลัมน์ | ชนิด | ข้อบังคับ | เหตุผล |
| --- | --- | --- | --- |
| id | INTEGER | `GENERATED BY DEFAULT AS IDENTITY` PK | ชี้แถวได้ไม่กำกวม และ BY DEFAULT ทำให้ seed ใส่ id 1–10 คงที่ได้ |
| title | VARCHAR(150) | NOT NULL | จำกัดความยาวกันข้อมูลผิดปกติ |
| author | VARCHAR(100) | NOT NULL | ชื่อผู้แต่งสั้นกว่าชื่อเรื่อง |
| category | VARCHAR(30) | NOT NULL | ตรงกับ enum ของ Zod |
| price | **NUMERIC(10,2)** | NOT NULL | จำนวนเงิน ห้าม FLOAT (กรณีศึกษา 1.3) ≙ DECIMAL ของ MySQL |
| year | INTEGER | NOT NULL | ปี พ.ศ. |
| isbn | VARCHAR(17) | **UNIQUE**, NULL ได้ | แถวเดิมได้ NULL และ UNIQUE ยอมให้ NULL หลายแถว |
| stock | INTEGER | NOT NULL **DEFAULT 0** | แถวเดิมต้องมีค่า จึงให้ค่าเริ่มต้น (ทางแก้ที่ 1) |
| "createdAt" | TIMESTAMP(3) | DEFAULT CURRENT_TIMESTAMP | ระบบใส่เอง ไม่รับจากผู้ใช้ |

### bookings (โจทย์ที่ 3)

| คอลัมน์ | ชนิด | ข้อบังคับ |
| --- | --- | --- |
| id | INTEGER | `GENERATED BY DEFAULT AS IDENTITY` PK |
| room | VARCHAR(20) | NOT NULL (Zod: R301, R302, R401, R402) |
| "bookedBy" | VARCHAR(100) | NOT NULL |
| date | DATE | NOT NULL (คืนเป็น `YYYY-MM-DD` ด้วย `to_char`) |
| "startHour" | INTEGER | `CHECK ("startHour" BETWEEN 8 AND 20)` |
| hours | INTEGER | `CHECK (hours BETWEEN 1 AND 4)` |
| — | — | `CHECK ("startHour" + hours <= 20)` |
| "bookingCode" | VARCHAR(20) | **UNIQUE**, NULL ได้ (เพิ่มใน Migration ที่ 4 หลังมี 10 แถว) |
| "createdAt" | TIMESTAMP(3) | DEFAULT CURRENT_TIMESTAMP |

### ลำดับ Migration และ Seed ที่ทำจริง

```
Applied 20261214000001/migrate create books table
$ bun scripts/seed.ts            → books 10 รายการ
Applied 20261214000002/migrate add isbn and stock
SELECT COUNT(*) FROM books WHERE isbn IS NULL AND stock = 0;        → 10  (ข้อมูลเดิมอยู่ครบ)

Applied 20261214000003/migrate create bookings table
$ bun scripts/seed.ts            → bookings 10 รายการ
Applied 20261214000004/migrate add booking code
SELECT COUNT(*) FROM bookings WHERE "bookingCode" IS NULL;          → 10
```

> **seed กับ IDENTITY:** การใส่ id เอง (1–10) ไม่ขยับตัวนับของ IDENTITY ถ้าไม่เลื่อน POST แรกจะได้ id 1 ซ้ำ
> seed จึงสั่ง `setval(pg_get_serial_sequence('books','id'), MAX(id))` ต่อท้ายทุกครั้ง
> (MySQL ไม่ต้องทำ เพราะ AUTO_INCREMENT ขยับตามค่าสูงสุดให้เอง)

---

## รหัสสถานะ

| สถานการณ์ | ใครตรวจ | รหัส | ตัวอย่างคำตอบ |
| --- | --- | --- | --- |
| รูปแบบผิด (ชนิด ช่วงค่า วันที่ไม่มีจริง id ไม่ใช่ตัวเลข) | Zod | 400 | `errors: [{ field: "price", … }]` |
| ข้อความยาวเกินคอลัมน์ | SQLSTATE `22001` | 400 | `errors: [{ field: "body", … }]` |
| PATCH แค่ `hours` แล้วผลรวมกับ `startHour` เดิมเกิน 20 | CHECK, SQLSTATE `23514` | 400 | `errors: [{ field: "hours", … }]` |
| ไม่พบรายการ (GET / PATCH / DELETE) | Service (`RETURNING` ไม่ได้แถว) | 404 | `{ statusCode: 404, message: "ไม่พบการจองรหัส 9999" }` |
| `isbn` / `bookingCode` ซ้ำ | UNIQUE, SQLSTATE `23505` | 409 | `errors: [{ field: "bookingCode", message: "bookingCode นี้ถูกใช้ไปแล้ว" }]` |

---

## ผลจริง

`bun test` บนฐาน `books_test`

```
 122 pass
 0 fail
```

`bun run http` (เปิดเซิร์ฟเวอร์จริง ส่งทุกคำขอใน requests.http) ตัดมาเฉพาะ bookings

```
✓ 200 GET /bookings/1          — 200 อ่านรายตัว (bookingCode ของข้อมูลตั้งต้นเป็น null)
✓ 400 GET /bookings/abc        — 400 id ไม่ใช่ตัวเลข (errors field: id)
✓ 201 POST /bookings           — 201 สร้างการจองใหม่
✓ 409 POST /bookings           — 409 bookingCode ซ้ำ (errors field: bookingCode)
✓ 400 POST /bookings           — 400 startHour + hours เกิน 20 นาฬิกา
✓ 200 PATCH /bookings/11       — 200 เลื่อน startHour เป็น 18 (สิ้นสุด 20 พอดี)
✓ 400 PATCH /bookings/11       — CHECK ของฐานข้อมูลปฏิเสธ (errors field: hours)
✓ 404 PATCH /bookings/9999     — 404 PATCH id ที่ไม่มี (ไม่ใช่ 500)
✓ 204 DELETE /bookings/11      — 204 ลบการจองที่เพิ่งสร้าง
✓ 404 GET /bookings/11         — 404 อ่านซ้ำหลังลบ

63 ตรง, 0 ไม่ตรง
```

ส่งไฟล์ `requests.nvim.http` ผ่าน rest.nvim (LazyVim) ทุกคำขอก็ได้ **63 ตรง, 0 ไม่ตรง** เช่นกัน

ตัวอย่างคำตอบ 409 จริง

```json
{
  "statusCode": 409,
  "message": "ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว",
  "errors": [{ "field": "bookingCode", "message": "bookingCode นี้ถูกใช้ไปแล้ว" }]
}
```

ข้อมูลยังอยู่หลังรีสตาร์ต (ข้อจำกัดที่ 1): POST ได้ id 11 → `Ctrl+C` → `bun run dev` ใหม่ → `GET /v1/books/11` ได้ **200** พร้อมข้อมูลเดิม

### สรุปการแก้ข้อจำกัดทั้งสาม

| ข้อจำกัด | ก่อน (week03) | หลัง (week04) |
| --- | --- | --- |
| 1 ข้อมูลหายเมื่อรีสตาร์ต | กลับเป็น 10 รายการทุกครั้ง | อยู่ในตารางของ pgrust และยังอยู่หลังรีสตาร์ต |
| 2 ค่าซ้ำ | POST ซ้ำได้ 201 ทุกครั้ง | UNIQUE ในฐานข้อมูลปฏิเสธ → 409 พร้อมชื่อฟิลด์ |
| 3 เปลี่ยนโครงสร้างแล้วไม่มีร่องรอย | ไม่มีไฟล์ใดบอก | 4 ไฟล์ใน `migrations/` + ตาราง `_sqlx_migrations` |

---

## ลำดับนำเสนอ (~5 นาที)

1. **(30 วิ) ปัญหา:** เปิด week03 แล้ว POST → รีสตาร์ต → GET ได้ 404 และ POST ซ้ำได้ 201 สองครั้ง คือข้อจำกัดที่ 1 และ 2
2. **(1 นาที) แบบจำลองข้อมูล:** เปิด `migrations/…0003_create_bookings_table.sql` ชี้ `VARCHAR(20)`, `DATE`, CHECK สามตัว
   และอธิบายว่าทำไมราคาของ books ต้องเป็น `NUMERIC` ไม่ใช่ `FLOAT`
3. **(1 นาที) Migration บนตารางที่มีข้อมูล:** `bun run db:status` ให้เห็น 4 รายการ แล้วเปิดไฟล์ที่ 4
   ทำไม `bookingCode` ต้องรับ NULL (แถวเดิม 10 แถวยังไม่มีรหัส และ UNIQUE ยอมให้ NULL ซ้ำได้)
   แล้วเปิด DBUI ใน LazyVim ให้เห็นตาราง `bookings` และ `_sqlx_migrations`
4. **(1 นาที) Provider / DI:** `db.ts` (pool เดียว) → `db.plugin.ts` (decorate) → `bookings.routes.ts` (`.use(dbPlugin)` + `new BookingsService(db)`)
5. **(1 นาที) สาธิตสด:** `requests.nvim.http` ใน LazyVim: POST 201 → POST รหัสเดิม 409 → PATCH id 9999 ได้ 404 →
   PATCH `{ "hours": 3 }` ได้ 400 จาก CHECK → รีสตาร์ตเซิร์ฟเวอร์แล้ว GET ยังเจอ
6. **(30 วิ) ปิด:** `bun test` 122 pass และตารางสรุปข้อจำกัดทั้งสาม

---

## คำถามที่อาจถูกถาม

1. **ทำไมไม่ใช้ Prisma กับ MySQL ตามใบงาน?**
   ต้องการเห็น Migration เป็น SQL ที่เขียนเอง และลองใช้เครื่องมือที่เขียนด้วย Rust (sqlx-cli, pgrust)
   แนวคิดยังเหมือนกันทุกข้อ คือไฟล์เรียงตามเวลา ตารางบันทึกว่ารันไฟล์ไหนแล้ว
   และเครื่องอื่นสั่งคำสั่งเดียวแล้วได้โครงสร้างเหมือนกัน (`sqlx migrate run` ≙ `prisma migrate deploy`)

2. **sqlx รู้ได้อย่างไรว่า Migration ไหนรันแล้ว และตรวจ drift อย่างไร?**
   ตาราง `_sqlx_migrations` เก็บ version และ checksum ของแต่ละไฟล์ `run` จะข้ามไฟล์ที่มีแล้ว
   ถ้ามีคนแก้ไฟล์ที่เคยรันไปแล้ว checksum ไม่ตรงและ `run` จะปฏิเสธ ส่วน Prisma ใช้ shadow database

3. **ถ้าไม่มีไฟล์ `.env` จะเกิดอะไร และเพื่อนในทีมทำอย่างไร?**
   แอปหยุดทันทีพร้อมข้อความ `ต้องกำหนด DATABASE_URL` เพื่อนต้องสร้างบัญชี `books_dev` ในฐานของตัวเอง
   (`CREATE ROLE` ในหัวข้อติดตั้ง ≙ ข้อ 0.4) แล้วคัดลอก `.env.example` เป็น `.env` และใส่รหัสของตน รหัสจริงจึงไม่ขึ้น git

4. **Zod ตรวจแล้ว ทำไมยังต้องมี UNIQUE และ CHECK ในฐานข้อมูล?**
   Zod เห็นแค่คำขอที่อยู่ตรงหน้า จึงไม่รู้ว่ารหัสซ้ำกับแถวที่มีอยู่หรือไม่
   และตอน PATCH ส่งมาแค่ `hours` Zod ก็ไม่เห็น `startHour` ในแถวเดิม ฐานข้อมูลเห็นทั้งแถวและทั้งตาราง
   และกันได้แม้คำสั่งมาจากโปรแกรมอื่นหรือมาพร้อมกัน

5. **ทำไมเพิ่ม `bookingCode` แบบ NOT NULL ทันทีไม่ได้?**
   แถวเดิม 10 แถวไม่มีค่าให้คอลัมน์ใหม่ PostgreSQL จึงปฏิเสธ Migration ทันที (เหมือนที่ Prisma เตือนในข้อ 4.3)
   ถ้าจำเป็นต้องบังคับจริง ให้แบ่งเป็นสามขั้น: เพิ่มแบบ NULL → `UPDATE` เติมรหัสไม่ซ้ำ → `ALTER COLUMN … SET NOT NULL`

6. **DI ใน Elysia ต่างจาก NestJS อย่างไร?**
   NestJS มี container ที่อ่านชนิดพารามิเตอร์ของ constructor แล้วสร้างให้ ส่วน Elysia ใช้ plugin ใส่ `db` ลงใน context
   แล้วเราสร้าง `new BookingsService(db)` เอง เป้าหมายเหมือนกัน คือใช้ pool เดียวทั้งแอป และส่งตัวปลอมเข้าไปแทนได้ตอนทดสอบ

7. **pgrust คืออะไร ต่างจาก PostgreSQL อย่างไร?**
   PostgreSQL ที่เขียนใหม่ด้วย Rust ทั้งหมด เข้ากันได้ทั้งโปรโตคอลและภาษา SQL ของ PostgreSQL 18
   driver (Bun.SQL), sqlx-cli, psql และ DBUI จึงใช้ได้โดยไม่ต้องแก้ ยังเป็นรุ่น beta (0.4) เหมาะกับงานเรียนมากกว่างานจริง
