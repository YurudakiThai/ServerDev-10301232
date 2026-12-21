# 10301232 การพัฒนาระบบฝั่งเซิร์ฟเวอร์ (Server-side Development)

รวมงานส่งทุกสัปดาห์ไว้ใน repo เดียว — เปิดโฟลเดอร์ `weekNN-*` เพื่อดูงานของสัปดาห์นั้น

## สารบัญ

| สัปดาห์ | งาน | Stack | โฟลเดอร์ | repo เดิม |
|---|---|---|---|---|
| 01 | API คำนวณค่าบริการ (shipping / fine / electricity) | NestJS + TypeScript | [`week01-assignment/`](week01-assignment/) | [NestJS-101-10301232-333](https://github.com/YurudakiThai/NestJS-101-10301232-333) @ `b99e42c` |
| 02 | ออกแบบ API, Routing, Payload, Versioning | NestJS + TypeScript | [`week02-assignment/`](week02-assignment/) | [02-API-Design-Routing-Payload-](https://github.com/YurudakiThai/02-API-Design-Routing-Payload-) @ `7476e3d` |
| 03 | ตรวจสอบข้อมูลด้วย Pipe + Zod | ElysiaJS + Bun | [`week03-assignment/assigment_coding/`](week03-assignment/assigment_coding/) | [week03-Pipe-Validation-Zod](https://github.com/YurudakiThai/week03-Pipe-Validation-Zod) @ `e74d894` |
| 04 | Data Modeling, ORM และ Migration | ElysiaJS + pgrust + sqlx | [`week04-assignment/week04-elysia/`](week04-assignment/week04-elysia/) | [04-Data-Modeling-pgrust-Migration](https://github.com/YurudakiThai/04-Data-Modeling-pgrust-Migration_333-ServerDev-10301232) @ `4601859` |
| 05 | อ่านข้อมูลข้ามตารางด้วย ORM (ร้านอาหาร) | ElysiaJS + Prisma 7 + pgrust | [`week05-prisma-MySQL/`](week05-prisma-MySQL/) | — (รวมใน repo เดียวนี้) |

> ใบงานที่ 3–5 ทำด้วย ElysiaJS + pgrust แทน NestJS + MySQL ตามที่ได้รับอนุญาต
> โดยคงแนวคิดของใบงานครบทุกข้อ (ดู `LAB-elysia.md` ในโฟลเดอร์สัปดาห์ที่ 4 และ README ของสัปดาห์ที่ 5)

## วิธีรันแต่ละสัปดาห์

แต่ละโฟลเดอร์มี `README.md` และ `scripts/demo.sh` ของตัวเอง เปิดอ่านในโฟลเดอร์นั้น

```bash
cd weekNN-assignment/<โปรเจกต์>
bun install          # หรือ npm install (สัปดาห์ 5)
bun run start:dev
bash scripts/demo.sh # ต้องเปิดเซิร์ฟเวอร์ก่อน
```

## โครงสร้าง repo

- `main` เส้นเดียว — ไม่มี long-lived branch
- tag `week01`…`week05` ปักที่ commit สุดท้ายของแต่ละสัปดาห์
- เทียบความเปลี่ยนแปลงระหว่างสัปดาห์: `git diff week04 week05`
- ไฟล์ `node_modules/`, `.env`, เอกสารใบงาน `.docx` ไม่ถูก track (ดู `.gitignore`)
