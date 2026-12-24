# Flowchart งานที่ 5 · Restaurants API

ผู้ใช้ส่งคำขอมา เซิร์ฟเวอร์ค้นร้านอาหารจากฐานข้อมูล แล้วส่ง JSON กลับ
ไฟล์นี้รวมใบงานที่ 5 ทุกข้อ และแสดงทีละขั้นว่าเครื่องมือตัวไหนทำอะไร

ฉบับที่กดเลือกคำขอแล้วดูเส้นทางได้: เปิด [`flowchart.html`](./flowchart.html) ในเบราว์เซอร์

## 1. Flowchart รวมทั้งใบงาน

ทำตามลำดับจากบนลงล่าง กล่องข้าวหลามตัดคือจุดที่ต้องตรวจก่อนไปต่อ

```mermaid
flowchart TD
  N0["ตอน 0.1–0.4<br/>สร้างตาราง 7 ตาราง<br/>schema.prisma → bun run db:migrate"]
  N1["ตอน 0.5<br/>ใส่ข้อมูล<br/>ภาค → ประเภทอาหาร → จังหวัด → อำเภอ → ร้าน → ตารางเชื่อม → รางวัล"]
  N2{"ตรวจ<br/>ได้ 13,032 ร้านไหม"}
  N3["ตอน 0.6<br/>ทำ API ฉบับแรก<br/>ได้แค่ districtId ยังไม่มีชื่อจังหวัด"]
  N4["ตอน 1.1–1.5<br/>อ่านข้ามตาราง<br/>include อำเภอ → จังหวัด → ภาค ใน findOne"]
  N5{"ตอน 1.6<br/>ลบจังหวัดที่ยังมีอำเภอไหม<br/>DELETE /v1/provinces/1"}
  N6["ตอน 2.1–2.3<br/>กรองตามประเภทอาหาร<br/>ผ่านตารางเชื่อม restaurant_food_types"]
  N7{"ตอน 2.4–2.6<br/>นับได้จำนวนร้านจริงไหม<br/>ต้องได้ 8,090"}
  N8{"ตอน 3<br/>ค้นชื่อ: Prisma ทำได้ไหม"}
  N9["ตอน 4.1–4.4<br/>รวมเป็น endpoint ค้นหา<br/>Zod ตรวจ → buildWhere → count → findMany → JSON"]
  N10{"ตอน 4.5<br/>เชียงใหม่ 651 และ Michelin 29 ไหม"}
  N11["ตอน 6.1–6.4<br/>ทำแบบฝึกหัด<br/>เติมโค้ด, ร้านในภาค, สรุปรายจังหวัด, ร้าน Michelin"]
  N12["ตอน 6.5<br/>เพิ่มช่องทางติดต่อ<br/>เพิ่ม 4 คอลัมน์ → เติม 314 ร้าน → กรอง hasInstagram ได้ 188"]
  N13["ผลรวม<br/>ผ่านทั้งหมด<br/>bun test 22 ผ่าน, requests.http 27 ตรง, ร้านยังอยู่ 13,032"]
  N0 --> N1
  N1 --> N2
  N2 -- ไม่ได้ --> S2["ตอนที่ 5<br/>ดูตารางอาการ<br/>P2003 แปลว่าใส่ร้านก่อนอำเภอ"]
  N2 -- ได้ --> N3
  N3 --> N4
  N4 --> N5
  N5 -- ใช่ --> S5["error-handler<br/>ตอบ 409<br/>P2003 ไม่ใช่ 500"]
  N5 -- ไม่ใช่ --> N6
  N6 --> N7
  N7 -- ไม่ --> S7["JOIN<br/>ได้ 9,742 ร้านซ้ำ<br/>แก้โดยใช้ some ซึ่งกลายเป็น EXISTS"]
  N7 -- ใช่ --> N8
  N8 -- ไม่ได้ --> S8["$queryRaw<br/>เขียน SQL เอง<br/>ส่งค่าเป็น $1 เพื่อความปลอดภัย"]
  N8 -- ได้ --> N9
  N9 --> N10
  N10 -- ไม่ตรง --> S10["ตอนที่ 5<br/>ดูตารางอาการ<br/>ตรวจเงื่อนไขหรือแถวซ้ำ"]
  N10 -- ตรง --> N11
  N11 --> N12
  N12 --> N13
```

## 2. เครื่องมือที่ใช้

```mermaid
flowchart LR
  A["curl<br/>ส่งคำขอ"] --> B["Elysia<br/>เลือก route"]
  B --> C["Zod<br/>ตรวจค่า"]
  C --> D["Service<br/>สร้างเงื่อนไข"]
  D --> E["Prisma<br/>แปลงเป็น SQL"]
  E --> F["pgrust<br/>ค้นข้อมูล"]
  F -. "ส่งผลกลับเป็น JSON" .-> A
```

| เครื่องมือ | ทำหน้าที่ | อยู่ในไฟล์ |
| --- | --- | --- |
| Bun | รันโค้ด TypeScript | `package.json` |
| ElysiaJS | เปิดเซิร์ฟเวอร์ รับคำขอ แล้วเลือกฟังก์ชันตาม URL | `app.ts`, `restaurants.routes.ts` |
| Zod | ตรวจค่าที่ส่งมา และแปลงชนิด เช่น `"20"` เป็น `20` | `restaurant.schema.ts` |
| Service | โค้ดของเราเอง ตัดสินใจว่าจะค้นอะไร และจัดรูปคำตอบ | `restaurants.service.ts` |
| Prisma | แปลงคำสั่ง TypeScript เป็น SQL แล้วส่งไปฐานข้อมูล | `db.ts`, `schema.prisma` |
| pgrust | ฐานข้อมูลแบบ PostgreSQL เก็บร้าน 13,032 ร้าน รันใน Docker | ฐานข้อมูล `week05_db` |
| error-handler | แปลงข้อผิดพลาดเป็น JSON พร้อมรหัส 400, 404, 409 หรือ 500 | `common/error-handler.ts` |

## 3. ตัวอย่างจริง: ขอร้านที่ขาย Seafood

```mermaid
flowchart TD
  A["curl<br/>GET /v1/restaurants?foodType=Seafood"] --> B{"Elysia<br/>มี route นี้ไหม"}
  B -- ไม่มี --> X1["404"]
  B -- มี --> C{"Zod<br/>ค่าถูกกฎไหม"}
  C -- ผิด --> X2["400"]
  C -- ถูก --> D["Zod<br/>เติม page = 1, limit = 20"]
  D --> E["Service<br/>buildWhere สร้างเงื่อนไข"]
  E --> F["Prisma count<br/>ได้ 1970 ร้าน"]
  F --> G{"Service<br/>หน้าที่ขอมีจริงไหม"}
  G -- ไม่มี --> X3["200 แต่ data ว่าง"]
  G -- มี --> H["Prisma findMany<br/>ดึงมา 20 ร้าน"]
  H --> I["Service<br/>จัดรูปข้อมูล"]
  I --> J["Elysia<br/>200 ส่ง JSON กลับ"]
```

**ขั้นที่ 1 · curl ส่งคำขอ**

```bash
curl "http://localhost:3000/v1/restaurants?foodType=Seafood"
```

**ขั้นที่ 2 · Elysia หา route** เจอ `GET /v1/restaurants` จึงไปต่อ

**ขั้นที่ 3 · Zod ตรวจค่าและเติมค่าเริ่มต้น** ผู้ใช้ส่งแค่ `foodType`

```js
{ page: 1, limit: 20, foodType: "Seafood", michelinOnly: false, hasInstagram: false }
```

**ขั้นที่ 4 · Service สร้างเงื่อนไข** `buildWhere()` ใส่เฉพาะตัวกรองที่ส่งมา คำว่า `some` แปลว่า มีอย่างน้อย 1 แถวที่ตรง

```js
{ foodTypes: { some: { foodType: { name: "Seafood" } } } }
```

**ขั้นที่ 5 · Prisma นับจำนวน** `prisma.restaurant.count({ where })` กลายเป็น SQL นี้ (ตัดให้สั้น)

```sql
SELECT COUNT(*) FROM restaurants
WHERE EXISTS (
  SELECT ... FROM restaurant_food_types LEFT JOIN food_types ...
  WHERE food_types.name = $1 )
-- $1 = "Seafood"  ได้ 1970
```

**ขั้นที่ 6 · Service คิดจำนวนหน้า** `Math.ceil(1970 / 20)` = 99 หน้า ขอหน้า 1 จึงมีจริง

**ขั้นที่ 7 · Prisma ดึงข้อมูล** `findMany` ส่ง SQL 5 คำสั่ง: ร้าน, อำเภอ, จังหวัด, ตารางเชื่อม, ประเภทอาหาร คำสั่งแรกคือ

```sql
SELECT id, "nameTh", "nameEn", "districtId", ... FROM restaurants
WHERE EXISTS ( ... )
ORDER BY id ASC LIMIT $2 OFFSET $3
-- $2 = 20, $3 = 0
```

**ขั้นที่ 8 · Service จัดรูป** ดึงชื่อที่ซ้อนอยู่ข้างในออกมาไว้ชั้นเดียว

```js
// ก่อน
district: { name: "เมืองภูเก็ต", province: { name: "ภูเก็ต" } }
// หลัง
district: "เมืองภูเก็ต", province: "ภูเก็ต"
```

**ขั้นที่ 9 · Elysia ส่ง JSON กลับ** (แสดง 1 จาก 20 ร้าน)

```json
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

### ถ้าส่งคำขออื่น

| คำขอ | หยุดที่ | ผล |
| --- | --- | --- |
| `/v1/restaurants?foodType=Seafood` | ผ่านทุกขั้น | 200, 1,970 ร้าน, 99 หน้า |
| `/v1/restaurants?limit=5000` | Zod | 400 `limit ต้องไม่เกิน 100 รายการต่อหน้า` ยังไม่ได้ส่ง SQL |
| `/v1/restaurants?page=99999` | Service หลังนับ | 200, `data: []` เพราะมีแค่ 652 หน้า |
| `/v1/toys` | Elysia | 404 `ไม่พบเส้นทาง /v1/toys` |

### ตัวกรองทั้ง 5 แบบ

ส่งพร้อมกันได้ ร้านต้องตรงทุกข้อ เช่น ภูเก็ต + Seafood ได้ 53 ร้าน

| ส่งมาแบบนี้ | Service สร้างเงื่อนไขนี้ | ได้ร้าน |
| --- | --- | ---: |
| `province=เชียงใหม่` | `district: { province: { name: "เชียงใหม่" } }` | 651 |
| `foodType=Seafood` | `foodTypes: { some: { foodType: { name: "Seafood" } } }` | 1,970 |
| `q=ครัว` | `nameTh: { startsWith: "ครัว" }` | 873 |
| `michelinOnly=true` | `michelinAwards: { some: {} }` | 29 |
| `hasInstagram=true` | `instagram: { not: null }` | 188 |

## 4. endpoint อื่น

| endpoint | ทำอะไร | ขั้นตอน |
| --- | --- | --- |
| `GET /v1/restaurants/:id` | อ่านร้านเดียว | Zod ตรวจ id (`abc` → 400) → `findUnique` → ไม่เจอ → 404, เจอ → 200 |
| `GET /v1/restaurants/michelin` | ร้านที่เคยได้รางวัล | `findMany` + `some: {}` → 29 ร้าน พร้อมปีและระดับ |
| `GET /v1/restaurants/search/raw?q=AIM` | ค้นกลางชื่อ เขียน SQL เอง | `$queryRaw` + `STRPOS` → 4 ร้าน (สูงสุด 20) |
| `GET /v1/restaurants/search/orm?q=AIM` | ค้นกลางชื่อ ให้ Prisma สร้าง SQL | `contains` → `LIKE '%AIM%'` → 4 ร้าน (สูงสุด 20) |
| `GET /v1/regions/ภาคใต้/restaurants` | ร้านในภาค | `count` ได้ 2,403 → `findMany` ถ้าหน้านั้นมีจริง |
| `GET /v1/provinces/summary` | จำนวนร้านแต่ละจังหวัด | `_count` 599 อำเภอ → `reduce` รวมเป็นจังหวัด → `sort` มากไปน้อย |
| `DELETE /v1/provinces/1` | ลบจังหวัด | ยังมีอำเภออ้างถึง → Prisma `P2003` → 409 |

## 5. เมื่อเกิด error (`error-handler.ts`)

ตรวจทีละข้อจากบนลงล่าง เจอข้อที่ใช่ก็ตอบเลย

```mermaid
flowchart TD
  A["Elysia onError"] --> B{"โค้ดเราโยน notFound ไหม<br/>HTTP"}
  B -- ใช่ --> B1["404"]
  B -- ไม่ใช่ --> C{"Zod ตรวจไม่ผ่านไหม<br/>VALIDATION"}
  C -- ใช่ --> C1["400"]
  C -- ไม่ใช่ --> D{"ไม่มี route ไหม<br/>NOT_FOUND"}
  D -- ใช่ --> D1["404"]
  D -- ไม่ใช่ --> E{"อ่าน JSON ไม่ได้ไหม<br/>PARSE"}
  E -- ใช่ --> E1["400"]
  E -- ไม่ใช่ --> F{"ลบแถวที่มีตารางอื่นอ้างถึงไหม<br/>P2003"}
  F -- ใช่ --> F1["409"]
  F -- ไม่ใช่ --> G{"ค่าซ้ำไหม<br/>P2002"}
  G -- ใช่ --> G1["409"]
  G -- ไม่ใช่ --> H{"ไม่มีแถวที่จะลบหรือแก้ไหม<br/>P2025"}
  H -- ใช่ --> H1["404"]
  H -- ไม่ใช่ --> I["500"]
```

## 6. เมื่อสั่ง `bun run start`

```mermaid
flowchart TD
  A{"db.ts<br/>มี DATABASE_URL ไหม"}
  A -- ไม่มี --> X["Error แล้วหยุดทำงาน"]
  A -- มี --> B["สร้าง PrismaClient 1 ตัว"]
  B --> C["Zod: ตั้งข้อความ error เป็นภาษาไทย"]
  C --> D["Elysia: ลงทะเบียน errorHandler"]
  D --> E["Elysia: เปิดหน้าเอกสาร /openapi"]
  E --> F["Elysia: ลงทะเบียน route / และ /v1"]
  F --> G["listen 3000 รอรับคำขอ"]
  G -- Ctrl+C --> H["prisma.$disconnect แล้วจบโปรแกรม"]
```

## 7. การเตรียมข้อมูล (ทำครั้งเดียว)

```mermaid
flowchart TD
  A["bun run transform<br/>อ่าน restaurant.json 13,035 ร้าน"] --> B{"มีภาค จังหวัด อำเภอครบไหม"}
  B -- ไม่ครบ --> X["ตัดทิ้ง 3 ร้าน"]
  B -- ครบ --> C["ได้ restaurants.json 13,032 ร้าน"]
  C --> D["bun run db:generate<br/>สร้างโค้ด Prisma Client"]
  D --> E["bun run db:migrate<br/>สร้างตาราง"]
  E --> F["bun run seed<br/>ใส่หนังสือ 10 เล่ม"]
  F --> G["bun run seed:restaurants<br/>ภาค 5, ประเภทอาหาร 26, จังหวัด 77, อำเภอ 599"]
  G --> H["ใส่ร้านครั้งละ 1,000<br/>แล้วอ่าน id กลับมา"]
  H --> I["ใส่ restaurant_food_types 27,515 แถว<br/>และ michelin_awards 84 แถว"]
  I --> J["bun run seed:contacts<br/>เติมช่องทางติดต่อ 314 ร้าน"]
```

ต้องใส่อำเภอก่อนร้าน เพราะร้านเก็บ `districtId` ถ้ายังไม่มีอำเภอจะผิด foreign key

## 8. ตารางในฐานข้อมูล

```mermaid
erDiagram
  regions ||--o{ provinces : "1 ภาคมีหลายจังหวัด"
  provinces ||--o{ districts : "1 จังหวัดมีหลายอำเภอ"
  districts ||--o{ restaurants : "1 อำเภอมีหลายร้าน"
  restaurants ||--o{ restaurant_food_types : "1 ร้านมีหลายประเภท"
  food_types ||--o{ restaurant_food_types : "1 ประเภทมีหลายร้าน"
  restaurants ||--o{ michelin_awards : "1 ร้านได้หลายปี"
```

ตัวอย่างร้าน id 1: `ภาคใต้` → `ภูเก็ต` → `เมืองภูเก็ต` → `AIM Phuket`

ตาราง `books` อยู่ในฐานข้อมูลเดียวกัน แต่ไม่เชื่อมกับตารางอื่น

## 9. อธิบายใบงานทุกข้อ

### ตอนที่ 0 เพิ่มตารางร้านอาหาร

เตรียมตารางและข้อมูลให้พร้อมก่อน

**0.1 ตรวจความพร้อม**

- โจทย์: ตรวจโครงการและ migration เดิม
- ที่ทำ: `bun x prisma migrate status`
- ผล: ขึ้นว่า Database schema is up to date มี 3 migration

**0.2 อ่านแผนผัง ER**

- โจทย์: ดูว่ามีตารางอะไร เชื่อมกันอย่างไร
- ที่ทำ: แยกไฟล์เดียวของ ททท. เป็น 7 ตาราง
- ผล: ภาค → จังหวัด → อำเภอ → ร้าน และร้านเชื่อมกับประเภทอาหารและรางวัล

**0.3 เขียน model**

- โจทย์: เขียน Region, Province, District ตามตัวอย่าง แล้วเขียน FoodType, Restaurant, RestaurantFoodType, MichelinAward เอง
- ที่ทำ: เขียนครบ 7 model ใน `schema.prisma`
- ผล: ชื่ออำเภอซ้ำข้ามจังหวัดได้ (เฉลิมพระเกียรติ มีทั้งสระบุรีและนครราชสีมา) จึงห้ามซ้ำเฉพาะในจังหวัดเดียวกัน

```prisma
model District {
  @@unique([provinceId, name])
}
model RestaurantFoodType {
  @@id([restaurantId, foodTypeId])
}
```

**0.4 สร้างตาราง**

- โจทย์: สั่ง migrate แล้วอ่าน `migration.sql`
- ที่ทำ: `bun run db:migrate`
- ผล: Prisma แปลง model เป็น `CREATE TABLE` และ `FOREIGN KEY` ให้

```sql
ALTER TABLE "provinces"
  ADD CONSTRAINT "provinces_regionId_fkey"
  FOREIGN KEY ("regionId")
  REFERENCES "regions"("id") ON DELETE RESTRICT
```

**0.5 ใส่ข้อมูล**

- โจทย์: เขียน `seed-restaurants.ts` ใส่ทีละชุด เรียงลำดับให้ถูก
- ที่ทำ: ใส่ภาค ประเภทอาหาร จังหวัด อำเภอ ก่อนร้าน แล้วใส่ร้านครั้งละ 1,000
- ผล: ร้าน 13,032, ตารางเชื่อม 27,515, รางวัล 84

**0.6 API ฉบับตั้งต้น**

- โจทย์: ทำ `GET /v1/restaurants` แบบแบ่งหน้า แล้วสังเกตคำตอบ
- ที่ทำ: ใช้ `findMany` กับ `skip` และ `take`
- ผล: ได้แค่ `districtId` เป็นตัวเลข ยังไม่มีชื่อจังหวัด ส่วน `limit=5000` ได้ 400 พร้อมบอกสาเหตุ

### ตอนที่ 1 อ่านข้อมูลข้ามตาราง

ให้คำตอบมีชื่ออำเภอ จังหวัด ภาค แทนตัวเลข

**1.1 ORM ทำงานอย่างไร**

- โจทย์: อธิบายขั้นตอนตั้งแต่โค้ดถึงฐานข้อมูล
- ที่ทำ: โค้ด TypeScript → Prisma สร้าง SQL → ฐานข้อมูลคืนแถว → Prisma ประกอบเป็น object
- ผล: ร้านที่มี 3 ประเภทอาหาร ในตารางคือ 3 แถว แต่ในโค้ดคือ object เดียวที่มี array 3 ตัว

**1.2 ดู SQL จริง**

- โจทย์: เปิด log ดูคำสั่งที่ Prisma ส่ง
- ที่ทำ: `PRISMA_LOG=query bun run start`
- ผล: `GET /v1/restaurants?foodType=Seafood` ส่ง SQL 6 คำสั่ง

**1.3 คอลัมน์ กับ ความสัมพันธ์**

- โจทย์: แยกให้ออกว่า `districtId` กับ `district` ต่างกันอย่างไร
- ที่ทำ: `districtId` คือคอลัมน์จริง ส่วน `district` คือทางไปตาราง districts
- ผล: กรองด้วยชื่อใช้ `district`, สร้างแถวใหม่ใช้ `districtId`

```ts
where: { districtId: 42 }
where: { district: { name: "หัวหิน" } }
```

**1.4 select กับ include**

- โจทย์: ลองเขียนทั้งสองแบบ
- ที่ทำ: `include` ได้ทุกคอลัมน์และเพิ่มตารางอื่น ส่วน `select` ได้เฉพาะที่ระบุ
- ผล: `findOne` ใช้ include เพราะต้องการครบ, `findAll` ใช้ select เพราะแสดงแค่บางช่อง

**1.5 findOne**

- โจทย์: อ่านร้านเดียวพร้อมอำเภอ จังหวัด ภาค
- ที่ทำ: `findUnique` + `include` 3 ชั้น แล้วดึงชื่อออกมาไว้ชั้นเดียว
- ผล: `/v1/restaurants/1` ได้ เมืองภูเก็ต, ภูเก็ต, ภาคใต้ ถ้าไม่มี id นั้นได้ 404

**1.6 ลบจังหวัดที่ยังมีอำเภอ**

- โจทย์: เปลี่ยนจาก 500 เป็น 409
- ที่ทำ: ดักรหัส `P2003` ใน `error-handler.ts`
- ผล: `DELETE /v1/provinces/1` ได้ 409 จังหวัดยังอยู่ครบ 77

### ตอนที่ 2 หลายต่อหลาย

กรองตามประเภทอาหารโดยไม่ให้ร้านซ้ำ

**2.1 ตารางเชื่อม**

- โจทย์: เข้าใจว่าทำไมต้องมี `restaurant_food_types`
- ที่ทำ: 1 แถว = 1 ร้านคู่กับ 1 ประเภท
- ผล: ร้านที่มีมากกว่า 1 ประเภทมี 6,767 ร้าน ประมาณครึ่งหนึ่ง

**2.2 ปัญหาแถวซ้ำ**

- โจทย์: ดูว่า JOIN ทำให้เกิดอะไร
- ที่ทำ: ร้านที่มีทั้ง Thai Food และ Seafood ออกมา 2 แถว
- ผล: หน้าแรกได้ร้านไม่ครบ 20 และจำนวนหน้าเกินจริง

**2.3 findAll ฉบับใหม่**

- โจทย์: เพิ่ม `province` และ `foodType`
- ที่ทำ: ใช้ `some` และเพิ่มประเภทอาหารกับ `_count` รางวัลในคำตอบ
- ผล: เชียงใหม่ 651, Seafood 1,970

```ts
foodTypes: { some: {
  foodType: { name: foodType } } }
```

**2.4 เทียบจำนวน**

- โจทย์: นับ 2 วิธีแล้วตอบว่าใช้เลขไหนคิดจำนวนหน้า
- ที่ทำ: รัน SQL ทั้งสองแบบกับฐานข้อมูลจริง
- ผล: JOIN ได้ 9,742 (จำนวนคู่) EXISTS ได้ 8,090 (จำนวนร้าน) ต้องใช้ 8,090

**2.5 ร้านที่เคยได้รางวัล**

- โจทย์: ลองเงื่อนไข 3 แบบ
- ที่ทำ: นับด้วย `some: {}`, `some: { year: 2025 }`, `none: {}`
- ผล: ได้ 29, 23 และ 13,003 ร้าน

**2.6 ทำไม some ไม่ซ้ำ**

- โจทย์: อธิบายเหตุผล
- ที่ทำ: `some` กลายเป็น `EXISTS` ซึ่งตอบแค่ มี หรือ ไม่มี
- ผล: ได้ร้านละ 1 แถวเสมอ ไม่ว่าจะตรงกี่ประเภท

### ตอนที่ 3 เขียน SQL เอง หรือใช้ ORM

ทำงานเดียวกัน 2 แบบแล้วเทียบ

**3.1 เมื่อไรต้องเขียนเอง**

- โจทย์: ดูตัวอย่างค้นหนังสือจากใบงานที่ 4
- ที่ทำ: ใช้ `$queryRaw` เมื่อ Prisma ไม่มีคำสั่งแบบนั้น
- ผล: เช่น รวม 2 คอลัมน์แล้วค้นแบบแยกตัวพิมพ์

**3.2 ค้นชื่อ 2 แบบ**

- โจทย์: เขียน `searchRaw` และ `searchOrm` แล้วเทียบผล
- ที่ทำ: raw ใช้ `STRPOS`, ORM ใช้ `contains`
- ผล: `ครัว` ได้เท่ากัน, `AIM` ได้ 4 เท่ากัน, `aim` ได้ 0 เท่ากัน ใบงานบอกว่าจะต่าง เพราะ MySQL ไม่แยกตัวพิมพ์ แต่ pgrust แยก

**3.3 เทียบคำสั่ง**

- โจทย์: จับคู่ Prisma กับ SQL
- ที่ทำ: `include` ↔ JOIN, `some` ↔ EXISTS, `count` ↔ COUNT(*)
- ผล: ตารางเต็มอยู่ใน README ข้อ 3.3 และภาคผนวก ก

**3.4 ความปลอดภัย**

- โจทย์: บอกว่าแบบไหนกัน SQL injection ได้
- ที่ทำ: ใช้ `$queryRaw` แบบ template ค่าจะถูกส่งแยกเป็น `$1`
- ผล: ห้ามใช้ `$queryRawUnsafe` กับค่าจากผู้ใช้

**3.5 เลือกแบบไหน**

- โจทย์: สรุปวิธีเลือก
- ที่ทำ: ใช้ Prisma เป็นหลัก
- ผล: เขียน SQL เองเมื่อ Prisma ทำไม่ได้ หรือเขียนแล้วอ่านยากกว่า

### ตอนที่ 4 ค้นหาร้านอาหารครบชุด

รวมทุกอย่างเป็น endpoint เดียว

**4.1 กฎ Zod**

- โจทย์: เขียนกฎของ page, limit, province, foodType, q, michelinOnly, id
- ที่ทำ: เขียนใน `restaurant.schema.ts`
- ผล: ข้อความ error ของกฎเหล่านี้ตรงกับใบงานทุกตัวอักษร

**4.2 buildWhere**

- โจทย์: รวมเงื่อนไขเฉพาะที่ส่งมา
- ที่ทำ: `q` ใช้ `startsWith` เพราะค้นขึ้นต้นคำใช้ index ช่วยได้
- ผล: เพิ่ม `escapeLike` จากใบงาน เพื่อให้ค้นเครื่องหมาย % ได้ถูก

**4.3 รับคำขอ**

- โจทย์: เขียน controller
- ที่ทำ: ใช้ `restaurants.routes.ts` ของ Elysia แทน controller ของ NestJS
- ผล: หน้าที่เหมือนกัน คือตรวจค่าแล้วส่งต่อให้ service

**4.4 ไฟล์ทดสอบ**

- โจทย์: รวมคำขอทุกกรณี
- ที่ทำ: `requests.http` และ `scripts/demo.sh`
- ผล: 27 คำขอ ตรงทั้ง 27

**4.5 ตารางผล**

- โจทย์: ส่งทุกคำขอแล้วกรอกผล
- ที่ทำ: รันกับฐานข้อมูลจริง
- ผล: ตรงกับที่ใบงานระบุ: เชียงใหม่ 651 และ Michelin 29

### ตอนที่ 5 ข้อผิดพลาดที่พบบ่อย

เมื่อผลไม่ตรง ให้ดูอาการแล้วตรวจตามนี้

| อาการ | สาเหตุ | วิธีตรวจ |
| --- | --- | --- |
| migrate ล้มด้วย `P3014` | บัญชีไม่มีสิทธิ์สร้างฐานข้อมูลชั่วคราว | ดูสิทธิ์ของบัญชี |
| seed ร้านล้มด้วย `P2003` | ยังไม่ได้ใส่อำเภอ | นับ `districts` ต้องได้ 599 |
| `districtId` เป็นค่าว่าง | ชื่ออำเภอซ้ำข้ามจังหวัด | ใช้กุญแจ จังหวัด\|อำเภอ |
| ร้านซ้ำ จำนวนหน้าเกิน | ใช้ JOIN แทน `some` | เทียบ 2 จำนวนในข้อ 2.4 |
| ประเภทอาหารว่างทุกร้าน | seed ไม่จบ | นับ `restaurant_food_types` ต้องได้ 27,515 |
| raw กับ ORM ได้ไม่เท่ากัน | แยกตัวพิมพ์ต่างกัน | ลองคำค้นภาษาไทย |
| `province=เชียงใหม่` ได้ว่าง | ไม่ได้เข้ารหัส URL | ใช้ `curl -G --data-urlencode` |

### ตอนที่ 6 แบบฝึกหัด

ใช้ทุกเรื่องที่เรียนมากับโจทย์ใหม่

**6.1 เติมโค้ด**

- โจทย์: เติมช่องว่าง 4 ข้อ
- ที่ทำ: คำตอบอยู่ด้านล่าง
- ผล: ข้อ 1 ขอข้อมูลเพิ่ม, ข้อ 2 และ 4 มีอย่างน้อย 1 แถว, ข้อ 3 ห้ามซ้ำเป็นคู่

```ts
1) include: { foodTypes: { select: {
     foodType: { select: { name: true } } } } }
2) foodTypes: { some: { foodType: { name: foodType } } }
3) @@unique([provinceId, name])
4) michelinAwards: { some: {} }
```

**6.2 ร้านในภาค**

- โจทย์: `GET /v1/regions/:name/restaurants` กรอง foodType ได้
- ที่ทำ: เดินจาก ร้าน → อำเภอ → จังหวัด → ภาค
- ผล: ภาคใต้ 2,403 ร้าน เฉพาะ Seafood 635

**6.3 จำนวนร้านแต่ละจังหวัด**

- โจทย์: `GET /v1/provinces/summary` ห้ามดึงร้านมาทั้งหมด
- ที่ทำ: `_count` รายอำเภอ 599 แถว แล้วรวมเป็นจังหวัด
- ผล: ประจวบคีรีขันธ์ 1,020, กรุงเทพมหานคร 1,001, เชียงใหม่ 651

**6.4 ร้าน Michelin**

- โจทย์: `GET /v1/restaurants/michelin` พร้อมปีและระดับ
- ที่ทำ: `some: {}` และ `select` รางวัล เรียงตามปี
- ผล: 29 ร้าน เช่น โอโภชนา ได้ Bib Gourmand ปี 2023, 2024, 2025

**6.5.1 เพิ่ม 4 คอลัมน์**

- โจทย์: เพิ่ม instagram, line, tiktok, youtube โดยไม่ล้างข้อมูล
- ที่ทำ: migration `add_restaurant_contacts` ทุกคอลัมน์ว่างได้
- ผล: ปลอดภัยเพราะแถวเดิมได้ค่า NULL ถ้าห้ามว่างโดยไม่มีค่าเริ่มต้น migration จะล้ม

```sql
ALTER TABLE "restaurants"
  ADD COLUMN "instagram" VARCHAR(255), …
```

**6.5.2 เติมข้อมูลติดต่อ**

- โจทย์: ห้ามสร้างแถวใหม่ ห้ามแตะคอลัมน์อื่น
- ที่ทำ: `seed-contacts.ts` ใช้ `updateMany`
- ผล: แก้ 314 ร้าน จำนวนร้านก่อนและหลัง 13,032 เท่าเดิม

**6.5.3 findOne คืนช่องทางติดต่อ**

- โจทย์: findAll ต้องไม่เปลี่ยน
- ที่ทำ: findOne ใช้ include จึงได้คอลัมน์ใหม่เอง ส่วน findAll ใช้ select จึงเหมือนเดิม
- ผล: มีเทสต์ตรวจทั้งสองข้อ

**6.5.4 กรอง hasInstagram**

- โจทย์: `?hasInstagram=true` พร้อมกฎ Zod
- ที่ทำ: `instagram: { not: null }`
- ผล: ได้ 188 ร้าน ถ้าส่ง `yes` ได้ 400

**6.5.5 บันทึก SQL**

- โจทย์: จด SQL ที่ตัวกรองส่งจริง
- ที่ทำ: ดูจาก `PRISMA_LOG=query`
- ผล: ฉบับเต็มอยู่ใน README ข้อ 6.5

```sql
WHERE "public"."restaurants"."instagram" IS NOT NULL
```

## 10. คำถามที่อาจถูกถาม

**ทำไม `page=99999` ได้ 200 ไม่ใช่ 404**
การค้นหารายการที่ไม่มีผลลัพธ์ถือว่าสำเร็จ จึงตอบ `data: []` ส่วน 404 ใช้เมื่อขอของชิ้นเดียวที่ไม่มี เช่น `/v1/restaurants/999999`

**ทำไมใช้ `some` ไม่ใช่ JOIN**
JOIN ให้ 1 แถวต่อ 1 คู่ ร้านที่มีทั้ง Thai Food และ Seafood จะซ้ำ 2 แถว นับได้ 9,742 ทั้งที่มีจริง 8,090 ร้าน ส่วน `some` กลายเป็น `EXISTS` ได้ร้านละ 1 แถว

**Prisma ส่ง SQL กี่คำสั่งต่อ 1 คำขอ**
`GET /v1/restaurants` ส่ง 6 คำสั่ง คือ `count` 1 และ `findMany` 5 ดูเองได้ด้วย `PRISMA_LOG=query bun run start`

**ทำไมเขียน `/michelin` ไว้เหนือ `/:id`**
ใน NestJS ถ้าวางไว้ทีหลัง คำว่า michelin จะถูกอ่านเป็น id ส่วน Elysia เลือก path ที่ตรงตัวก่อนเสมอ งานนี้วางไว้ก่อนเพื่อให้อ่านง่าย

**`escapeLike` ทำอะไร**
ใน `LIKE` เครื่องหมาย `%` แปลว่าอะไรก็ได้ ฟังก์ชันนี้ใส่ `\` นำหน้าให้ค้นหาตัว `%` จริง ค้น `%` จึงได้ 3 ร้าน ไม่ใช่ทุกร้าน
