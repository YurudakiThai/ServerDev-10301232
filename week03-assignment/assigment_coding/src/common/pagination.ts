// ค่าของ page/limit ถูกแปลงและตรวจด้วย Zod แล้ว (common/schemas/pagination.schema.ts)
// ไฟล์นี้เหลือเพียงการห่อรายการด้วย data + meta ให้ทุกเส้นทางตอบรูปแบบเดียวกัน
export type Paginated<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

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
