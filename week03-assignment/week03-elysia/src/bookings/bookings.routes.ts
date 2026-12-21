import { Elysia, status } from 'elysia';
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
    .decorate('bookings', new BookingsService())

    .get(
      '',
      ({ bookings, query }) =>
        bookings.findAll(
          { room: query.room, date: query.date },
          query.page,
          query.limit,
        ),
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
      ({ bookings, query }) => ({ data: bookings.search(query.q) }),
      {
        query: SearchBookingsSchema,
        detail: { tags: ['bookings'], summary: 'ค้นหาการจองจากชื่อผู้จอง' },
      },
    )

    .get('/:id', ({ bookings, params }) => bookings.findOne(params.id), {
      params: BookingIdSchema,
      detail: { tags: ['bookings'], summary: 'อ่านการจองรายตัว' },
    })

    .post('', ({ bookings, body }) => status(201, bookings.create(body)), {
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
      ({ bookings, params }) => {
        bookings.remove(params.id);
        return status(204);
      },
      {
        params: BookingIdSchema,
        detail: { tags: ['bookings'], summary: 'ลบการจอง' },
      },
    );
