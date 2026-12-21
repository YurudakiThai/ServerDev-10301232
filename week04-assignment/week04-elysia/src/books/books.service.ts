import type { SQL } from 'bun';
import { toHttpError as mapDbError } from '../common/db-errors';
import { notFound } from '../common/errors';
import type {
  CreateBookDto,
  QueryBooksDto,
  UpdateBookDto,
} from './book.schema';

// แถวจาก PostgreSQL: NUMERIC มาเป็น string เพื่อไม่เสียความแม่นยำ
type BookRow = {
  id: number;
  title: string;
  author: string;
  category: string;
  price: string;
  year: number;
  isbn: string | null;
  stock: number;
  createdAt: Date;
};

// camelCase ต้องอยู่ใน "" เสมอใน PostgreSQL
const COLUMNS = 'id, title, author, category, price, year, isbn, stock, "createdAt"';

const toHttpError = (error: unknown) =>
  mapDbError(error, { field: 'isbn', message: 'ISBN นี้ถูกใช้ไปแล้ว' });

export class BooksService {
  // รับ pool ทาง constructor (Dependency Injection) ไม่สร้างการเชื่อมต่อเอง
  constructor(private readonly db: SQL) {}

  async findAll({ category, page, limit }: QueryBooksDto) {
    const where = category ? this.db`WHERE category = ${category}` : this.db``;
    // นับและอ่านใน transaction เดียว ให้ total ตรงกับ data ที่อ่าน
    return this.db.begin(async (tx) => {
      const [{ total }] = await tx`SELECT COUNT(*)::int AS total FROM books ${where}`;
      const totalPages = Math.ceil(total / limit);
      const rows: BookRow[] =
        page > totalPages
          ? []
          : await tx`SELECT ${tx.unsafe(COLUMNS)} FROM books ${where}
                     ORDER BY id LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
      return {
        data: rows.map(toResponse),
        meta: { page, limit, total, totalPages },
      };
    });
  }

  async search(keyword: string) {
    // ส่งคำค้นเป็นพารามิเตอร์ (กัน SQL injection) และ strpos หาตามตัวอักษร ไม่ตีความ % กับ _
    const rows: BookRow[] = await this.db`
      SELECT ${this.db.unsafe(COLUMNS)} FROM books
      WHERE strpos(lower(title || ' ' || author), ${keyword.toLowerCase()}) > 0
      ORDER BY id`;
    return rows.map(toResponse);
  }

  async findOne(id: number) {
    const [row]: BookRow[] = await this.db`
      SELECT ${this.db.unsafe(COLUMNS)} FROM books WHERE id = ${id}`;
    if (!row) throw notFound(`ไม่พบหนังสือรหัส ${id}`);
    return toResponse(row);
  }

  async create(dto: CreateBookDto) {
    try {
      // RETURNING: ได้แถวที่ฐานข้อมูลเติม id และ createdAt ให้ในคำสั่งเดียว
      const [row]: BookRow[] = await this.db`
        INSERT INTO books ${this.db(dto)} RETURNING ${this.db.unsafe(COLUMNS)}`;
      return toResponse(row);
    } catch (error) {
      throw toHttpError(error);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    let row: BookRow | undefined;
    try {
      [row] = await this.db`
        UPDATE books SET ${this.db(dto)} WHERE id = ${id}
        RETURNING ${this.db.unsafe(COLUMNS)}`;
    } catch (error) {
      throw toHttpError(error);
    }
    // ไม่มีแถวให้แก้ ≙ P2025 ของ Prisma
    if (!row) throw notFound(`ไม่พบหนังสือรหัส ${id}`);
    return toResponse(row);
  }

  async remove(id: number): Promise<void> {
    const rows = await this.db`DELETE FROM books WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) throw notFound(`ไม่พบหนังสือรหัส ${id}`);
  }
}

// คง price เป็น JSON number ตามสัญญา API เดิม แม้ในตารางเป็น NUMERIC
function toResponse(book: BookRow) {
  return { ...book, price: Number(book.price) };
}
