import { Elysia } from 'elysia';
import {
  QueryRestaurantSchema,
  RestaurantIdParamSchema,
  SearchRestaurantSchema,
} from './restaurant.schema';
import { restaurantsService } from './restaurants.service';

export const restaurantsRoutes = () =>
  new Elysia({ prefix: '/restaurants', name: 'restaurants' })
    .get('', ({ query }) => restaurantsService.findAll(query), {
      query: QueryRestaurantSchema,
      detail: {
        tags: ['restaurants'],
        summary: 'ค้นหาร้านอาหาร (จังหวัด / ประเภทอาหาร / คำค้น / รางวัลMichelin)',
      },
    })
    // เส้นทางคงที่ต้องอยู่เหนือ /:id ไม่งั้น "michelin" หรือ "search" ถูกจับเป็น id
    .get('/michelin', () => restaurantsService.findMichelin(), {
      detail: { tags: ['restaurants'], summary: 'ร้านที่เคยได้รางวัล Michelin พร้อมปีและระดับ' },
    })
    .get(
      '/search/raw',
      ({ query }) => restaurantsService.searchRaw(query.q),
      {
        query: SearchRestaurantSchema,
        detail: { tags: ['restaurants'], summary: 'ข้อ 3.2 ค้นกลางคำด้วย $queryRaw (เขียนเอง)' },
      },
    )
    .get(
      '/search/orm',
      ({ query }) => restaurantsService.searchOrm(query.q),
      {
        query: SearchRestaurantSchema,
        detail: { tags: ['restaurants'], summary: 'ข้อ 3.2 ค้นกลางคำด้วย Prisma (contains)' },
      },
    )
    .get('/:id', ({ params }) => restaurantsService.findOne(params.id), {
      params: RestaurantIdParamSchema,
      detail: { tags: ['restaurants'], summary: 'อ่านร้านอาหารรายตัวพร้อมพื้นที่สามชั้น' },
    });
