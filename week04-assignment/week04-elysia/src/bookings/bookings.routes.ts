import { Elysia, status } from 'elysia';
import { dbPlugin } from '../db/db.plugin';
import {
  BookingIdSchema,
  CreateBookingSchema,
  QueryBookingsSchema,
  SearchBookingsSchema,
  UpdateBookingSchema,
} from './booking.schema';
import { BookingsService } from './bookings.service';

export const bookingsRoutes = () =>
  new Elysia({ prefix: '/bookings', name: 'bookings' })
    .use(dbPlugin) // เทียบ imports: [PrismaModule]
    .resolve(({ db }) => ({ bookings: new BookingsService(db) }))

    .get(
      '',
      ({ bookings, query }) =>
        bookings.findAll(query),
      {
        query: QueryBookingsSchema,
        detail: {
          tags: ['bookings'],
          summary: 'รายการจอง (กรองห้องและวันที่)',
        },
      },
    )

    .get(
      '/search',
      async ({ bookings, query }) => ({
        data: await bookings.search(query.q),
      }),
      {
        query: SearchBookingsSchema,
        detail: { tags: ['bookings'], summary: 'ค้นหาการจองจากชื่อผู้จอง' },
      },
    )

    .get('/:id', ({ bookings, params }) => bookings.findOne(params.id), {
      params: BookingIdSchema,
      detail: { tags: ['bookings'], summary: 'อ่านการจองรายตัว' },
    })

    .post('', async ({ bookings, body }) =>
      status(201, await bookings.create(body)), {
      body: CreateBookingSchema,
      detail: {
        tags: ['bookings'],
        summary: 'สร้างการจองใหม่ (กฎ: startHour + hours ≤ 20)',
      },
    })

    .patch(
      '/:id',
      ({ bookings, params, body }) => bookings.update(params.id, body),
      {
        params: BookingIdSchema,
        body: UpdateBookingSchema,
        detail: { tags: ['bookings'], summary: 'แก้ไขการจองบางเขตข้อมูล' },
      },
    )

    .delete(
      '/:id',
      async ({ bookings, params }) => {
        await bookings.remove(params.id); // รอให้ลบเสร็จก่อนตอบ 204
        return status(204);
      },
      {
        params: BookingIdSchema,
        detail: { tags: ['bookings'], summary: 'ลบการจอง' },
      },
    );
