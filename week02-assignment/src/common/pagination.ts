import { BadRequestException } from '@nestjs/common';

// เพดานจำนวนรายการต่อหน้า กันไม่ให้คำขอเดียวดึงข้อมูลทั้งหมด (ใบงานตอน 3.3)
export const MAX_LIMIT = 50;

export type Paginated<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

// ค่าจาก Query String เป็นข้อความเสมอ ค่าเริ่มต้นจึงเป็นข้อความด้วย แล้วค่อยแปลงและตรวจขอบเขต
export function parsePagination(page = '1', limit = '10') {
  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  if (page.trim() === '' || !Number.isInteger(pageNumber) || pageNumber < 1) {
    throw new BadRequestException('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  }
  if (
    limit.trim() === '' ||
    !Number.isInteger(limitNumber) ||
    limitNumber < 1 ||
    limitNumber > MAX_LIMIT
  ) {
    throw new BadRequestException(
      `limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง ${MAX_LIMIT}`,
    );
  }
  return { page: pageNumber, limit: limitNumber };
}

// ห่อรายการด้วย data + meta เสมอ ไม่คืนอาเรย์เปล่า ๆ (ใบงานตอน 3.2)
export function paginate<T>(
  items: T[],
  page: number,
  limit: number,
): Paginated<T> {
  const start = (page - 1) * limit;
  return {
    data: items.slice(start, start + limit),
    meta: {
      page,
      limit,
      total: items.length,
      totalPages: Math.ceil(items.length / limit),
    },
  };
}
