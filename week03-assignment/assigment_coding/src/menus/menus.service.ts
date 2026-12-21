import { Injectable, NotFoundException } from '@nestjs/common';
import { Menu, MenuCategory, menus } from './menus.data.js';
import { paginate } from '../common/pagination.js';

export type MenuFilter = {
  category?: MenuCategory;
  shop?: string;
  maxPrice?: number;
};

@Injectable()
export class MenusService {
  private items: Menu[] = structuredClone(menus);
  private nextId = 11;

  // ส่ง shop และ maxPrice มาพร้อมกันได้ ต้องผ่านทั้งสองเงื่อนไข (AND)
  // เช็ก maxPrice === undefined ไม่ใช่ !maxPrice เพราะ maxPrice=0 เป็นค่าที่ถูกต้อง
  findAll(filter: MenuFilter, page: number, limit: number) {
    const filtered = this.items.filter(
      (m) =>
        (filter.category === undefined || m.category === filter.category) &&
        (filter.shop === undefined || m.shop === filter.shop) &&
        (filter.maxPrice === undefined || m.price <= filter.maxPrice),
    );
    return paginate(filtered, page, limit);
  }

  // ค้นจากชื่ออาหารและชื่อร้าน ไม่แยกตัวพิมพ์ใหญ่เล็ก
  search(keyword: string) {
    const k = keyword.toLowerCase();
    return this.items.filter((m) =>
      `${m.name} ${m.shop}`.toLowerCase().includes(k),
    );
  }

  findOne(id: number): Menu {
    const item = this.items.find((m) => m.id === id);
    if (!item) {
      throw new NotFoundException(`ไม่พบเมนูรหัส ${id}`);
    }
    return item;
  }

  create(input: Omit<Menu, 'id'>): Menu {
    const item: Menu = { id: this.nextId++, ...input };
    this.items.push(item);
    return item;
  }

  update(id: number, changes: Partial<Omit<Menu, 'id'>>): Menu {
    const item = this.findOne(id);
    Object.assign(item, changes);
    return item;
  }

  remove(id: number): void {
    const item = this.findOne(id);
    this.items.splice(this.items.indexOf(item), 1);
  }
}
