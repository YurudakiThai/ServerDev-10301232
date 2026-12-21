# งานที่ 2 (CLO1) · การออกแบบ API, Routing, รูปแบบข้อมูล และเวอร์ชัน

รายวิชา 10301232 การพัฒนาระบบฝั่งเซิร์ฟเวอร์ · ใบงานที่ 2

ทำครบทุกตอน: ตัวอย่างรวม `books` (ตอน 0–5) และโจทย์ทั้ง 3 ข้อของตอนที่ 6
(`equipments`, `menus`, `bookings`) แต่ละทรัพยากรมีครบ 6 เส้นทางภายใต้ `/v1`
พร้อมชุดทดสอบอัตโนมัติ **81 tests ผ่านทั้งหมด**

## วิธีรัน

```bash
bun install          # ติดตั้งไลบรารี
bun run start:dev    # เปิดเซิร์ฟเวอร์ที่ http://localhost:3000
bun run test:e2e     # รันชุดทดสอบทั้งหมด (81 tests)
bash scripts/demo.sh # ยิงคำขอทุกกรณีแล้วแสดงเมท็อด เส้นทาง รหัสสถานะ และผลลัพธ์ (ต้องเปิดเซิร์ฟเวอร์ก่อน)
```

หรือเปิด `requests.http` ใน VS Code (ส่วนขยาย REST Client) แล้วกด Send Request ทีละคำขอ
ไฟล์นี้คือ **API Contract** ตามตอน 4.4: ทุกคำขอมีคำอธิบายว่าคาดหวังรหัสสถานะใด

> ข้อมูลอยู่ในหน่วยความจำ การสร้าง แก้ และลบจะหายเมื่อรีสตาร์ต ถ้ารัน demo ซ้ำโดยไม่รีสตาร์ต
> รหัสที่ POST ได้จะเป็น 12, 13, … แทน 11

## เส้นทางทั้งหมด

ทุกทรัพยากร (`books`, `equipments`, `menus`, `bookings`) มีรูปแบบเดียวกัน

| ลำดับประกาศ | เมท็อดและเส้นทาง | สำเร็จ | ผิดพลาด |
| ---------- | ----------------------------------------- | ----------------------- | ---------------------- |
| 1 | `GET /v1/<ทรัพยากร>?page=&limit=&<ตัวกรอง>` | 200 `{ data, meta }` | 400 |
| 2 | `GET /v1/<ทรัพยากร>/search?q=` | 200 `{ data }` | 400 ไม่มี q |
| 3 | `GET /v1/<ทรัพยากร>/:id` | 200 อ็อบเจกต์ (ไม่ห่อ data) | 400 id ไม่ใช่ตัวเลข / 404 |
| 4 | `POST /v1/<ทรัพยากร>` | 201 รายการใหม่ + id | 400 |
| 5 | `PATCH /v1/<ทรัพยากร>/:id` | 200 รายการหลังแก้ | 400 / 404 |
| 6 | `DELETE /v1/<ทรัพยากร>/:id` | 204 ไม่มี body | 400 / 404 |

`search` ประกาศ **ก่อน** `:id` เสมอ (ตอน 2.5–2.6) ยืนยันได้จาก log ตอนเปิดเซิร์ฟเวอร์:

```
BooksController {/books} (version: 1):
Mapped {/books, GET} (version: 1) route
Mapped {/books/search, GET} (version: 1) route
Mapped {/books/:id, GET} (version: 1) route
Mapped {/books, POST} (version: 1) route
Mapped {/books/:id, PATCH} (version: 1) route
Mapped {/books/:id, DELETE} (version: 1) route
```

## โครงสร้าง

```
src/
├── main.ts                 สร้างแอป → setupApp → listen
├── app.setup.ts            เปิด URI versioning (/v1) ใช้ร่วมกับชุดทดสอบ
├── common/
│   ├── pagination.ts       parsePagination (ค่าเริ่มต้น 1/10 เพดาน 50) + paginate → { data, meta }
│   ├── query-parsers.ts    ตรวจตัวกรองใน Query String, คำค้น q, วันที่ YYYY-MM-DD
│   └── body-validator.ts   ตรวจ body ของ POST/PATCH ตามกฎของแต่ละเขตข้อมูล
├── books/                  ตัวอย่างรวมตอน 5
├── equipments/             โจทย์ 1
├── menus/                  โจทย์ 2
├── bookings/               โจทย์ 3
│   ├── <ชื่อ>.data.ts       ข้อมูลตั้งต้น 10 รายการ + ชนิดข้อมูล + ค่าที่เลือกได้ (enum)
│   ├── dto/                CreateDto, UpdateDto และกฎ (ความยาว ช่วงตัวเลข ตัวเลือก)
│   ├── <ชื่อ>.controller.ts รับค่า → ตรวจ → ส่งต่อ
│   └── <ชื่อ>.service.ts    กรอง ค้นหา แบ่งหน้า เพิ่ม แก้ ลบ + 404
└── demo/                   ตอน 2.3: พิสูจน์ว่าค่าจาก path/query เป็น string
test/
├── setup-app.ts            สร้างแอปทดสอบ (เรียก setupApp เหมือน main.ts)
├── books.e2e-spec.ts       ตารางผลตอน 5.3 ทุกแถว + /demo
├── equipments.e2e-spec.ts  โจทย์ 1
├── menus.e2e-spec.ts       โจทย์ 2
└── bookings.e2e-spec.ts    โจทย์ 3
```

การแบ่งหน้าที่:

- **Controller** อ่านค่าด้วย `@Param` `@Query` `@Body` → ตรวจและแปลงชนิด → ส่งให้ Service ไม่มีตรรกะการกรอง
- **Service** ไม่รู้ว่าค่ามาจากส่วนไหนของคำขอ รับค่าที่ถูกต้องแล้วมาทำงาน และโยน `NotFoundException` เมื่อไม่พบ
  (`update` / `remove` เรียก `findOne` ก่อน จึงได้ 404 รูปแบบเดียวกันทุกเส้นทาง)
- **common/** ใช้ร่วมทุกทรัพยากร ข้อความ error จึงเหมือนกันทั้งระบบ
- ทุกข้อผิดพลาดใช้คลาสของ NestJS (`BadRequestException` / `NotFoundException`) จึงได้ body
  `{ message, error, statusCode }` เสมอ ไม่มี 500

## กฎของแต่ละโจทย์

| โจทย์         | เขตข้อมูล (ขอบเขต)                                                                                                                             | ตัวกรอง (AND)                                               | ค้นหา `q`        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------- |
| 1 equipments | name 1–120 อักขระ · type ∈ camera/laptop/sensor/projector · status ∈ available/borrowed/repair · pricePerDay จำนวนเต็ม 0–5000 · year 2550–2569 | `type`, `status` (ค่านอกรายการ → 400)                       | ชื่ออุปกรณ์         |
| 2 menus      | name 1–120 · shop 1–60 · category ∈ rice/noodle/drink/dessert · price 10–500 · spicyLevel 0–5                                                | `shop` (ตรงตัว), `maxPrice` (ราคา ≤ ค่า, ต้องเป็นจำนวนเต็ม ≥ 0) | ชื่ออาหาร + ชื่อร้าน |
| 3 bookings   | room ∈ R301/R302/R401/R402 · bookedBy 1–80 · date YYYY-MM-DD (ต้องเป็นวันที่มีจริง) · startHour 8–18 · hours 1–4                                    | `room`, `date`                                             | ชื่อผู้จอง          |

การค้นหาทุกโจทย์ไม่แยกตัวพิมพ์ใหญ่เล็ก (`toLowerCase` ทั้งสองฝั่ง)

กฎของ body ที่ใช้กับทุกโจทย์ (`common/body-validator.ts`):

- POST ต้องส่งครบทุกเขต / PATCH ส่งเฉพาะเขตที่จะแก้ แต่ต้องมีอย่างน้อย 1 เขต
- เขตที่ไม่อยู่ใน DTO เช่น `id` → 400 `ไม่รับเขตข้อมูล id` (id เป็นของระบบ ตอน 3.1)
- ตัวเลขต้องเป็น number ใน JSON จริง `"200"` (string) หรือ `99.5` → 400

## ผลการทำงานจริง (จาก scripts/demo.sh)

ผลแบบรายการแสดงเป็น `ids` + `meta` ให้อ่านง่าย

```
=== ตัวอย่างรวม books (ใบงานตอน 5.3) ===
GET    /v1/books?page=1&limit=3                     200  {"ids":[1,2,3],"meta":{"page":1,"limit":3,"total":10,"totalPages":4}}
GET    /v1/books?category=programming               200  {"ids":[3,6,8],"meta":{"page":1,"limit":10,"total":3,"totalPages":1}}
GET    /v1/books?page=0                             400  {"message":"page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป","error":"Bad Request","statusCode":400}
GET    /v1/books?limit=100                          400  {"message":"limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50","error":"Bad Request","statusCode":400}
GET    /v1/books/search?q=ฐานข้อมูล                   200  {"ids":[4,10]}
GET    /v1/books/search                             400  {"message":"ต้องระบุคำค้น q ใน Query String","error":"Bad Request","statusCode":400}
GET    /v1/books/3                                  200  {"id":3,"title":"โครงสร้างข้อมูลและอัลกอริทึม","author":"ธนกฤต วงศ์เรือง","category":"programming","price":390,"year":2564}
GET    /v1/books/99                                 404  {"message":"ไม่พบหนังสือรหัส 99","error":"Not Found","statusCode":404}
GET    /v1/books/abc                                400  {"message":"Validation failed (numeric string is expected)","error":"Bad Request","statusCode":400}
POST   /v1/books                                    201  {"id":11,"title":"วิศวกรรมซอฟต์แวร์","author":"สิรินทร์ ใจงาม","category":"programming","price":440,"year":2567}
PATCH  /v1/books/3                                  200  {"id":3,"title":"โครงสร้างข้อมูลและอัลกอริทึม","author":"ธนกฤต วงศ์เรือง","category":"programming","price":350,"year":2564}
DELETE /v1/books/11                                 204
GET    /books/3                                     404  {"message":"Cannot GET /books/3","error":"Not Found","statusCode":404}

=== โจทย์ 1 equipments ===
GET    /v1/equipments?page=2&limit=4                200  {"ids":[5,6,7,8],"meta":{"page":2,"limit":4,"total":10,"totalPages":3}}
GET    /v1/equipments?type=laptop&status=available  200  {"ids":[3],"meta":{"page":1,"limit":10,"total":1,"totalPages":1}}
GET    /v1/equipments?type=drone                    400  {"message":"type ต้องเป็นหนึ่งใน camera, laptop, sensor, projector","error":"Bad Request","statusCode":400}
GET    /v1/equipments/search?q=SENSOR               200  {"ids":[6,7,8]}
GET    /v1/equipments/3                             200  {"id":3,"name":"MacBook Air M2","type":"laptop","status":"available","pricePerDay":400,"year":2566}
GET    /v1/equipments/99                            404  {"message":"ไม่พบอุปกรณ์รหัส 99","error":"Not Found","statusCode":404}
POST   /v1/equipments                               201  {"id":11,"name":"GoPro Hero 12","type":"camera","status":"available","pricePerDay":200,"year":2567}
POST   /v1/equipments                               400  {"message":"pricePerDay ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5000","error":"Bad Request","statusCode":400}
PATCH  /v1/equipments/1                             200  {"id":1,"name":"Canon EOS R50","type":"camera","status":"borrowed","pricePerDay":300,"year":2566}
DELETE /v1/equipments/11                            204

=== โจทย์ 2 menus ===
GET    /v1/menus?limit=3                            200  {"ids":[1,2,3],"meta":{"page":1,"limit":3,"total":10,"totalPages":4}}
GET    /v1/menus?shop=ร้านป้าแดง&maxPrice=50          200  {"ids":[1],"meta":{"page":1,"limit":10,"total":1,"totalPages":1}}
GET    /v1/menus?maxPrice=-1                        400  {"message":"maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป","error":"Bad Request","statusCode":400}
GET    /v1/menus/search?q=coffee                    200  {"ids":[7,8]}
GET    /v1/menus/2                                  200  {"id":2,"name":"ข้าวมันไก่","shop":"ร้านเฮียตี๋","category":"rice","price":45,"spicyLevel":1}
POST   /v1/menus                                    201  {"id":11,"name":"ข้าวไข่เจียว","shop":"ร้านป้าแดง","category":"rice","price":40,"spicyLevel":0}
POST   /v1/menus                                    400  {"message":"category ต้องเป็นหนึ่งใน rice, noodle, drink, dessert","error":"Bad Request","statusCode":400}
PATCH  /v1/menus/4                                  200  {"id":4,"name":"ก๋วยเตี๋ยวต้มยำ","shop":"ร้านลุงชัย","category":"noodle","price":50,"spicyLevel":5}
DELETE /v1/menus/11                                 204

=== โจทย์ 3 bookings ===
GET    /v1/bookings?room=R301&date=2026-12-07       200  {"ids":[1,2],"meta":{"page":1,"limit":10,"total":2,"totalPages":1}}
GET    /v1/bookings?date=07-12-2026                 400  {"message":"date ต้องอยู่ในรูปแบบ YYYY-MM-DD","error":"Bad Request","statusCode":400}
GET    /v1/bookings/search?q=somchai                200  {"ids":[1,5]}
GET    /v1/bookings/4                               200  {"id":4,"room":"R401","bookedBy":"Pawina Sukcharoen","date":"2026-12-08","startHour":8,"hours":4}
POST   /v1/bookings                                 201  {"id":11,"room":"R302","bookedBy":"Napat Chaiyo","date":"2026-12-11","startHour":13,"hours":2}
POST   /v1/bookings                                 400  {"message":"startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18","error":"Bad Request","statusCode":400}
PATCH  /v1/bookings/3                               200  {"id":3,"room":"R302","bookedBy":"Anucha Promma","date":"2026-12-07","startHour":14,"hours":1}
DELETE /v1/bookings/11                              204
```

### ตารางบันทึกผลตอน 3.6

| คำขอ | รหัส | Body |
| ------------------------------------ | --- | -------------------------------------------------------------------- |
| `GET /v1/books?page=1&limit=3` | 200 | data รหัส 1–3, meta `{ page: 1, limit: 3, total: 10, totalPages: 4 }` |
| `GET /v1/books?category=programming` | 200 | data รหัส 3, 6, 8, meta.total = 3 |
| `GET /v1/books?page=0` | 400 | `page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป` |
| `GET /v1/books?limit=100` | 400 | `limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50` |
| `GET /v1/books/99` | 404 | `ไม่พบหนังสือรหัส 99` |
| `DELETE /v1/books/1` | 204 | ไม่มี body |

## ลำดับนำเสนอ (ประมาณ 5 นาที)

1. **หลักการออกแบบ** (45 วินาที) เส้นทางเป็นคำนามพหูพจน์ การกระทำอยู่ที่เมท็อด
   ยกกรณีศึกษาที่ 1: ลบบน GET ถูก crawler/prefetch เรียกเองจนข้อมูลหาย
2. **โครงสร้าง** (1 นาที) เปิด `src/` ชี้ว่า 4 ทรัพยากรมีรูปแบบเดียวกัน และ `common/` ที่ใช้ร่วม
   ชี้ `app.setup.ts` ที่ทำให้ทุกเส้นทางอยู่ใต้ `/v1`
3. **โค้ดหนึ่งโจทย์** (1 นาที) เปิด `menus.controller.ts`: `@Query` → `parseOptionalNonNegativeInt` → Service
   แล้วเปิด `menus.service.ts` ชี้การกรอง AND และ `maxPrice === undefined` (เพราะ 0 เป็นค่าที่ถูกต้อง)
4. **สาธิตสด** (1.5 นาที) `bun run start:dev` ชี้ log RouterExplorer ว่า search อยู่ก่อน `:id`
   แล้ว `bash scripts/demo.sh` ชี้ 201 (POST), 204 (DELETE ไม่มี body), 400 (`type=drone`), 404 (`/books/3` ไม่มีเวอร์ชัน)
5. **พิสูจน์ด้วยการทดสอบ** (30 วินาที) `bun run test:e2e` ได้ 81 passed
6. **API Contract** (15 วินาที) เปิด `requests.http` กด Send Request ให้ดูหนึ่งคำขอ

### คำถามที่อาจถูกถาม

- **ทำไม `GET /v1/books/search` ต้องประกาศก่อน `GET /v1/books/:id`?**
  NestJS จับคู่ตามลำดับประกาศ `:id` รับได้ทุกค่า ถ้าอยู่ก่อน คำว่า `search` จะถูกมองเป็น id
  แล้ว `ParseIntPipe` ตอบ 400 `numeric string is expected` ทั้งที่ไม่เกี่ยวกับการค้นหาเลย
- **ทำไม DELETE ตอบ 204 ไม่ใช่ 200?** ลบแล้วไม่มีข้อมูลให้คืน 204 No Content บอกว่าสำเร็จและไม่มี body
  ใช้ `@HttpCode(204)` เพราะ NestJS ให้ 200 เป็นค่าเริ่มต้น (POST ได้ 201 อัตโนมัติ)
- **PUT กับ PATCH ต่างกันอย่างไร ทำไมเลือก PATCH?** PUT แทนที่ทั้งรายการ เขตที่ไม่ส่งจะหาย
  PATCH แก้เฉพาะเขตที่ส่ง ตรงกับ `UpdateDto` ที่ทุกเขตมี `?` และ validator แบบ `partial`
- **ทำไม id ไม่อยู่ใน DTO และส่ง id มาแล้วได้ 400?** id ระบบเป็นผู้กำหนด ถ้ายอมรับ
  ผู้เรียกอาจตั้ง id ซ้ำหรือเขียนทับรายการอื่นได้ TypeScript type หายไปตอนรันจริง จึงต้องตรวจ body เองใน `validateBody`
- **ทำไมต้องเรียก `setupApp` ในชุดทดสอบด้วย?** ชุดทดสอบไม่ได้รัน `main.ts` ถ้าไม่เปิด versioning
  เส้นทางจะไม่มี `/v1` และทดสอบได้ 404 ทั้งที่รันจริงได้ แยกไว้ไฟล์เดียวจึงตั้งค่าตรงกันเสมอ
- **ทำไมใช้ `structuredClone(data)` แทน `[...data]`?** `[...]` คัดลอกแค่อาเรย์ อ็อบเจกต์ข้างในยังเป็นตัวเดียวกัน
  PATCH ที่ใช้ `Object.assign` จะไปแก้ข้อมูลตั้งต้น ทำให้ชุดทดสอบถัดไป (แอปใหม่) เห็นค่าที่ถูกแก้ค้างอยู่
- **ทำไม `date=2026-02-30` ได้ 400 ทั้งที่ตรงรูปแบบ?** รูปแบบถูกแต่วันไม่มีจริง ตรวจโดยแปลงเป็น `Date`
  แล้วเทียบกลับว่าได้สตริงเดิม
- **ทำไมเลือก Path versioning `/v1` ไม่ใช้ Header?** เห็นเวอร์ชันใน URL ทดสอบจากเบราว์เซอร์และ `.http` ได้ทันที
  ถ้าจะเปลี่ยนเป็น Header แก้ที่ `app.setup.ts` จุดเดียว ไม่ต้องแก้ Controller
