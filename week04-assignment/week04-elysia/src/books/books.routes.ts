import { Elysia, status } from 'elysia';
import { dbPlugin } from '../db/db.plugin';
import {
  BookIdSchema,
  CreateBookSchema,
  QueryBooksSchema,
  SearchBooksSchema,
  UpdateBookSchema,
} from './book.schema';
import { BooksService } from './books.service';

/**
 * Elysia "Controller" = plugin ที่มี prefix ของตัวเอง
 *
 * สังเกตว่าไม่มีการเรียก Pipe หรือ if ตรวจข้อมูลใน handler เลย:
 *   { query: QueryBooksSchema }  ← เฟรมเวิร์กตรวจ + coerce ให้ก่อนเข้า handler
 *   { body: CreateBookSchema }   ← ค่าที่ได้ผ่านการ strip คีย์เกินมาแล้ว
 */
export const booksRoutes = () =>
  new Elysia({ prefix: '/books', name: 'books' })
    .use(dbPlugin) // เทียบ imports: [PrismaModule]
    .resolve(({ db }) => ({ books: new BooksService(db) }))

    .get(
      '',
      ({ books, query }) =>
        books.findAll(query),
      {
        query: QueryBooksSchema,
        detail: {
          tags: ['books'],
          summary: 'รายการหนังสือ (แบ่งหน้า / กรองหมวด)',
        },
      },
    )

    // เส้นทางคงที่ต้องอยู่เหนือ :id ไม่งั้น "search" ถูกจับเป็น id
    .get('/search', async ({ books, query }) => ({ data: await books.search(query.q) }), {
      query: SearchBooksSchema,
      detail: { tags: ['books'], summary: 'ค้นหาหนังสือจากชื่อหรือผู้แต่ง' },
    })

    .get('/:id', ({ books, params }) => books.findOne(params.id), {
      params: BookIdSchema,
      detail: { tags: ['books'], summary: 'อ่านหนังสือรายตัว' },
    })

    .post('', async ({ books, body }) => status(201, await books.create(body)), {
      body: CreateBookSchema,
      detail: { tags: ['books'], summary: 'สร้างหนังสือใหม่ (id ถูกกำหนดโดยระบบ)' },
    })

    .patch('/:id', ({ books, params, body }) => books.update(params.id, body), {
      params: BookIdSchema,
      body: UpdateBookSchema,
      detail: { tags: ['books'], summary: 'แก้ไขหนังสือบางเขตข้อมูล' },
    })

    .delete(
      '/:id',
      async ({ books, params }) => {
        await books.remove(params.id); // รอให้ลบเสร็จก่อนตอบ 204
        return status(204);
      },
      {
        params: BookIdSchema,
        detail: { tags: ['books'], summary: 'ลบหนังสือ' },
      },
    );
