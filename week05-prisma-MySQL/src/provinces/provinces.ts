import { Elysia } from 'elysia';
import { z } from 'zod';
import { prisma } from '../db';

export const ProvinceIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^-?\d+$/, 'id ต้องเป็นจำนวนเต็ม')
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(-2147483648, 'id อยู่นอกช่วงของชนิด INT')
        .max(2147483647, 'id อยู่นอกช่วงของชนิด INT'),
    ),
});

export class ProvincesService {
  /**
   * 6.3 จำนวนร้านของแต่ละจังหวัด เรียงจากมากไปน้อย
   * นับจากฝั่งจังหวัดด้วย _count ของตารางลูก (ไม่ดึงแถวร้านขึ้นมาทั้งหมด)
   * Prisma นับความสัมพันธ์ที่อยู่ลึกได้แค่ชั้นลูกโดยตรง (province → districts)
   * จึงนับรายอำเภอแล้วรวมในโปรแกรม — จำนวนแถวที่ดึงมาคือจำนวนอำเภอ (599) ไม่ใช่จำนวนร้าน (13,032)
   */
  async summary() {
    const provinces = await prisma.province.findMany({
      select: {
        id: true,
        name: true,
        region: { select: { name: true } },
        districts: { select: { _count: { select: { restaurants: true } } } },
      },
    });

    return {
      data: provinces
        .map((p) => ({
          province: p.name,
          region: p.region.name,
          restaurantCount: p.districts.reduce((sum, d) => sum + d._count.restaurants, 0),
        }))
        .sort(
          (a, b) =>
            b.restaurantCount - a.restaurantCount || a.province.localeCompare(b.province, 'th'),
        ),
    };
  }

  /**
   * ข้อ 1.6 ตัวอย่างการลบจังหวัดที่ยังมีอำเภออยู่
   * onDelete: Restrict ทำให้ฐานข้อมูลปฏิเสธการลบ (P2003) → error-handler แปลเป็น 409
   * ถ้าไม่มีข้อมูลอ้างอิงจริงจะลบสำเร็จ แต่ข้อมูลชุดนี้ทุกจังหวัดมีย่านอำเภอ
   */
  async remove(id: number) {
    await prisma.province.delete({ where: { id } });
    return { message: 'ลบจังหวัดสำเร็จ', id };
  }
}

export const provincesService = new ProvincesService();

export const provincesRoutes = () =>
  new Elysia({ prefix: '/provinces', name: 'provinces' })
    .get('/summary', () => provincesService.summary(), {
      detail: { tags: ['provinces'], summary: 'จำนวนร้านอาหารของแต่ละจังหวัด (มาก → น้อย)' },
    })
    .delete('/:id', ({ params }) => provincesService.remove(params.id), {
      params: ProvinceIdParamSchema,
      detail: {
        tags: ['provinces'],
        summary: 'ลบจังหวัด (ตัวอย่าง onDelete: Restrict → 409 เมื่อยังมีอำเภออ้างถึง)',
      },
    });
