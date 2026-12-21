import { notFound } from '../common/errors';
import { prisma } from '../db';
import type { QueryRestaurantDto } from './restaurant.schema';

/**
 * กันอักขระพิเศษของ LIKE (% _ \) ในคำค้นจากผู้ใช้
 * Prisma ส่ง contains/startsWith เป็น LIKE โดยไม่ escape ให้เอง (% และ _ จึงกลายเป็นไวลด์การ์ด)
 * ทำให้ผลไม่ตรงกับ STRPOS ของ searchRaw — escape ด้วย \ แล้ว PostgreSQL LIKE จะเทียบเป็นตัวอักษรจริง
 */
export const escapeLike = (keyword: string) => keyword.replace(/[\\%_]/g, '\\$&');

export class RestaurantsService {
  /**
   * ประกอบเงื่อนไข where จากตัวเลือกที่มีการส่งมาเท่านั้น
   * เงื่อนไขที่ผู้เรียกไม่ได้ส่งจะไม่ถูกกำหนดค่าลงในอ็อบเจกต์
   */
  private buildWhere({ province, foodType, q, michelinOnly, hasInstagram }: QueryRestaurantDto) {
    return {
      ...(province ? { district: { province: { name: province } } } : {}),
      ...(foodType ? { foodTypes: { some: { foodType: { name: foodType } } } } : {}),
      // startsWith ไม่ใช่ contains: ค้นขึ้นต้นคำใช้ดัชนีได้ ต่างจากค้นกลางคำที่ต้องไล่อ่านทุกแถว
      ...(q ? { nameTh: { startsWith: escapeLike(q) } } : {}),
      ...(michelinOnly ? { michelinAwards: { some: {} } } : {}),
      // 6.5 ร้านที่มีค่าในคอลัมน์ instagram → WHERE "instagram" IS NOT NULL
      ...(hasInstagram ? { instagram: { not: null } } : {}),
    };
  }

  async findAll(query: QueryRestaurantDto) {
    const { page, limit } = query;
    const where = this.buildWhere(query);

    const total = await prisma.restaurant.count({ where });
    const totalPages = Math.ceil(total / limit);

    // หน้าที่เกินจำนวนหน้าทั้งหมดตอบ 200 พร้อม data ว่าง (ไม่ใช่ 404) แต่ meta ยังบอกจำนวนหน้าจริง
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
      meta: { page, limit, total, totalPages },
    };
  }

  /**
   * 6.4 ร้านที่เคยได้รางวัล Michelin — ความสัมพันธ์ที่แถวแม่ส่วนใหญ่ไม่มีแถวลูก
   * ใช้ some: {} แปลงเป็น WHERE EXISTS (ไม่ใช่เทียบค่าในคอลัมน์) และแนบปี/ระดับของแต่ละรางวัล
   */
  async findMichelin() {
    const restaurants = await prisma.restaurant.findMany({
      where: { michelinAwards: { some: {} } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        nameTh: true,
        district: { select: { name: true, province: { select: { name: true } } } },
        michelinAwards: { select: { year: true, level: true }, orderBy: { year: 'asc' } },
      },
    });

    return {
      data: restaurants.map((r) => ({
        id: r.id,
        nameTh: r.nameTh,
        district: r.district.name,
        province: r.district.province.name,
        awards: r.michelinAwards.map((a) => ({ year: a.year, level: a.level })),
      })),
    };
  }

  /**
   * ข้อ 3.2 แบบที่หนึ่ง เขียนคำสั่งเอง
   * ใบงานต้นฉบับ (MySQL) ใช้ LOCATE(CAST(? AS BINARY), CAST(nameTh AS BINARY)) > 0
   * บน pgrust/PostgreSQL ใช้ STRPOS ซึ่งเทียบตัวพิมพ์ใหญ่-เล็กตามค่าจริงของคอลัมน์
   * ค่าถูกส่งผ่าน placeholder $1 ของ Prisma ไม่ได้ต่อเข้าไปในข้อความคำสั่ง
   */
  async searchRaw(keyword: string) {
    return prisma.$queryRaw<{ id: number; nameTh: string }[]>`
      SELECT id, "nameTh"
      FROM restaurants
      WHERE STRPOS("nameTh", ${keyword}) > 0
      ORDER BY id ASC
      LIMIT 20
    `;
  }

  /** ข้อ 3.2 แบบที่สอง เขียนผ่าน ORM — contains แปลเป็น LIKE '%คำค้น%' (escape % _ \ ก่อน) */
  async searchOrm(keyword: string) {
    return prisma.restaurant.findMany({
      where: { nameTh: { contains: escapeLike(keyword) } },
      select: { id: true, nameTh: true },
      orderBy: { id: 'asc' },
      take: 20,
    });
  }

  async findOne(id: number) {
    // include เอาทุกคอลัมน์ของร้านมา แล้วแนบอำเภอ → จังหวัด → ภาค มาเป็นอ็อบเจกต์ซ้อนสามชั้น
    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      include: {
        district: {
          select: {
            name: true,
            province: { select: { name: true, region: { select: { name: true } } } },
          },
        },
      },
    });

    if (!restaurant) throw notFound(`ไม่พบร้านอาหารรหัส ${id}`);

    const { district, ...rest } = restaurant;
    // แบนสามชั้นให้เหลือสามคอลัมน์ก่อนส่งออก (รูปคำตอบไม่จำเป็นต้องเหมือนรูปตาราง)
    return {
      ...rest,
      district: district.name,
      province: district.province.name,
      region: district.province.region.name,
    };
  }
}

export const restaurantsService = new RestaurantsService();
