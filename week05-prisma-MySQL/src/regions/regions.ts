import { Elysia } from 'elysia';
import { z } from 'zod';
import { prisma } from '../db';

export const RegionNameParamSchema = z.object({
  name: z.string().trim().min(1, 'name ต้องไม่เป็นข้อความว่าง'),
});

export const RegionRestaurantsQuerySchema = z.object({
  page: z.coerce.number().int('page ต้องเป็นจำนวนเต็ม').min(1, 'page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป').default(1),
  limit: z.coerce
    .number()
    .int('limit ต้องเป็นจำนวนเต็ม')
    .min(1, 'limit ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป')
    .max(100, 'limit ต้องไม่เกิน 100 รายการต่อหน้า')
    .default(20),
  foodType: z.string().trim().min(1, 'foodType ต้องไม่เป็นข้อความว่าง').optional(),
});
export type RegionRestaurantsQueryDto = z.infer<typeof RegionRestaurantsQuerySchema>;

export class RegionsService {
  /**
   * 6.2 ร้านในภาคที่ระบุ — เดินความสัมพันธ์สามชั้น restaurant → district → province → region
   * และคัดกรองประเภทอาหารผ่านตารางเชื่อมด้วย some (ไม่สร้างแถวซ้ำ)
   */
  async findRestaurants(regionName: string, { page, limit, foodType }: RegionRestaurantsQueryDto) {
    const where = {
      district: { province: { region: { name: regionName } } },
      ...(foodType ? { foodTypes: { some: { foodType: { name: foodType } } } } : {}),
    };

    const total = await prisma.restaurant.count({ where });
    const totalPages = Math.ceil(total / limit);
    const data =
      page > totalPages
        ? []
        : await prisma.restaurant.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { id: 'asc' },
            select: {
              id: true,
              nameTh: true,
              nameEn: true,
              district: { select: { name: true, province: { select: { name: true } } } },
              foodTypes: { select: { foodType: { select: { name: true } } } },
              _count: { select: { michelinAwards: true } },
            },
          });

    return {
      data: data.map((r) => ({
        id: r.id,
        nameTh: r.nameTh,
        nameEn: r.nameEn,
        district: r.district.name,
        province: r.district.province.name,
        foodTypes: r.foodTypes.map((f) => f.foodType.name),
        michelinCount: r._count.michelinAwards,
      })),
      meta: { page, limit, total, totalPages, region: regionName },
    };
  }
}

export const regionsService = new RegionsService();

export const regionsRoutes = () =>
  new Elysia({ prefix: '/regions', name: 'regions' }).get(
    '/:name/restaurants',
    ({ params, query }) => regionsService.findRestaurants(params.name, query),
    {
      params: RegionNameParamSchema,
      query: RegionRestaurantsQuerySchema,
      detail: { tags: ['regions'], summary: 'ร้านอาหารในภาค (คัดกรองประเภทอาหารเพิ่มได้)' },
    },
  );
