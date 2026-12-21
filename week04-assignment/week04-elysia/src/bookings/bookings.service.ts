import type { SQL } from 'bun';
import { toHttpError as mapDbError, sqlState } from '../common/db-errors';
import { HttpError, notFound } from '../common/errors';
import type {
  CreateBookingDto,
  QueryBookingsDto,
  UpdateBookingDto,
} from './booking.schema';

type BookingRow = {
  id: number;
  room: string;
  bookedBy: string;
  date: string;
  startHour: number;
  hours: number;
  bookingCode: string | null;
  createdAt: Date;
};

// to_char: คืนวันที่เป็น 'YYYY-MM-DD' ตามสัญญา API เดิม ไม่ให้ driver แปลงเป็น Date ที่ติดเขตเวลา
const COLUMNS =
  'id, room, "bookedBy", to_char(date, \'YYYY-MM-DD\') AS date, "startHour", hours, "bookingCode", "createdAt"';

const toHttpError = (error: unknown) => {
  // check_violation (23514) ≙ ด่านที่สองของกฎ startHour + hours ≤ 20
  // เกิดได้ตอน PATCH แค่ฟิลด์เดียว ที่ Zod ไม่เห็นอีกฟิลด์ในแถวเดิม
  if (sqlState(error) === '23514') {
    return new HttpError(400, 'ข้อมูลที่ส่งมาไม่ถูกต้อง', [
      {
        field: 'hours',
        message: 'เวลาสิ้นสุดการจอง (startHour + hours) ต้องไม่เกิน 20 นาฬิกา',
      },
    ]);
  }
  return mapDbError(error, {
    field: 'bookingCode',
    message: 'bookingCode นี้ถูกใช้ไปแล้ว',
  });
};

export class BookingsService {
  // รับ pool ทาง constructor (Dependency Injection)
  constructor(private readonly db: SQL) {}

  // room และ date ส่งมาพร้อมกันได้ ต้องผ่านทั้งสองเงื่อนไข (AND)
  async findAll({ room, date, page, limit }: QueryBookingsDto) {
    const db = this.db;
    const where = db`WHERE TRUE
      ${room ? db`AND room = ${room}` : db``}
      ${date ? db`AND date = ${date}::date` : db``}`;
    return db.begin(async (tx) => {
      const [{ total }] = await tx`SELECT COUNT(*)::int AS total FROM bookings ${where}`;
      const totalPages = Math.ceil(total / limit);
      const data: BookingRow[] =
        page > totalPages
          ? []
          : await tx`SELECT ${tx.unsafe(COLUMNS)} FROM bookings ${where}
                     ORDER BY id LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
      return { data, meta: { page, limit, total, totalPages } };
    });
  }

  // ค้นจากชื่อผู้จอง ไม่แยกตัวพิมพ์ใหญ่เล็ก และไม่ตีความ % _ เป็น wildcard
  search(keyword: string): Promise<BookingRow[]> {
    return this.db`
      SELECT ${this.db.unsafe(COLUMNS)} FROM bookings
      WHERE strpos(lower("bookedBy"), ${keyword.toLowerCase()}) > 0
      ORDER BY id`;
  }

  async findOne(id: number) {
    const [row]: BookingRow[] = await this.db`
      SELECT ${this.db.unsafe(COLUMNS)} FROM bookings WHERE id = ${id}`;
    if (!row) throw notFound(`ไม่พบการจองรหัส ${id}`);
    return row;
  }

  async create(dto: CreateBookingDto) {
    try {
      const [row]: BookingRow[] = await this.db`
        INSERT INTO bookings ${this.db(dto)} RETURNING ${this.db.unsafe(COLUMNS)}`;
      return row;
    } catch (error) {
      throw toHttpError(error);
    }
  }

  async update(id: number, dto: UpdateBookingDto) {
    let row: BookingRow | undefined;
    try {
      [row] = await this.db`
        UPDATE bookings SET ${this.db(dto)} WHERE id = ${id}
        RETURNING ${this.db.unsafe(COLUMNS)}`;
    } catch (error) {
      throw toHttpError(error);
    }
    if (!row) throw notFound(`ไม่พบการจองรหัส ${id}`); // ≙ P2025
    return row;
  }

  async remove(id: number): Promise<void> {
    const rows = await this.db`DELETE FROM bookings WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) throw notFound(`ไม่พบการจองรหัส ${id}`);
  }
}
