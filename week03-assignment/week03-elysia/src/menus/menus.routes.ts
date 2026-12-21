import { Elysia, status } from 'elysia';
import {
  CreateMenuSchema,
  MenuIdSchema,
  QueryMenusSchema,
  SearchMenusSchema,
  UpdateMenuSchema,
} from './menu.schema';
import { MenusService } from './menus.service';

export const menusRoutes = () =>
  new Elysia({ prefix: '/menus', name: 'menus' })
    .decorate('menus', new MenusService())

    .get(
      '',
      ({ menus, query }) =>
        menus.findAll(
          {
            category: query.category,
            shop: query.shop,
            maxPrice: query.maxPrice,
          },
          query.page,
          query.limit,
        ),
      {
        query: QueryMenusSchema,
        detail: {
          tags: ['menus'],
          summary: 'รายการเมนู (กรองหมวด ร้าน และราคาสูงสุด)',
        },
      },
    )

    .get('/search', ({ menus, query }) => ({ data: menus.search(query.q) }), {
      query: SearchMenusSchema,
      detail: { tags: ['menus'], summary: 'ค้นหาเมนูจากชื่ออาหารหรือร้าน' },
    })

    .get('/:id', ({ menus, params }) => menus.findOne(params.id), {
      params: MenuIdSchema,
      detail: { tags: ['menus'], summary: 'อ่านเมนูรายตัว' },
    })

    .post('', ({ menus, body }) => status(201, menus.create(body)), {
      body: CreateMenuSchema,
      detail: {
        tags: ['menus'],
        summary: 'สร้างเมนูใหม่ (กฎ: drink/dessert → spicyLevel = 0)',
      },
    })

    .patch('/:id', ({ menus, params, body }) => menus.update(params.id, body), {
      params: MenuIdSchema,
      body: UpdateMenuSchema,
      detail: { tags: ['menus'], summary: 'แก้ไขเมนูบางเขตข้อมูล' },
    })

    .delete(
      '/:id',
      ({ menus, params }) => {
        menus.remove(params.id);
        return status(204);
      },
      {
        params: MenuIdSchema,
        detail: { tags: ['menus'], summary: 'ลบเมนู' },
      },
    );
