import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Equipment,
  EquipmentStatus,
  EquipmentType,
  equipments,
} from './equipments.data.js';
import { paginate } from '../common/pagination.js';

export type EquipmentFilter = {
  type?: EquipmentType;
  status?: EquipmentStatus;
};

@Injectable()
export class EquipmentsService {
  private items: Equipment[] = structuredClone(equipments);
  private nextId = 11;

  // ส่ง type และ status มาพร้อมกันได้ ต้องผ่านทั้งสองเงื่อนไข (AND)
  findAll(filter: EquipmentFilter, page: number, limit: number) {
    const filtered = this.items.filter(
      (e) =>
        (!filter.type || e.type === filter.type) &&
        (!filter.status || e.status === filter.status),
    );
    return paginate(filtered, page, limit);
  }

  // ค้นจากชื่อ ไม่แยกตัวพิมพ์ใหญ่เล็ก
  search(keyword: string) {
    const k = keyword.toLowerCase();
    return this.items.filter((e) => e.name.toLowerCase().includes(k));
  }

  findOne(id: number): Equipment {
    const item = this.items.find((e) => e.id === id);
    if (!item) {
      throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    }
    return item;
  }

  create(input: Omit<Equipment, 'id'>): Equipment {
    const item: Equipment = { id: this.nextId++, ...input };
    this.items.push(item);
    return item;
  }

  update(id: number, changes: Partial<Omit<Equipment, 'id'>>): Equipment {
    const item = this.findOne(id);
    Object.assign(item, changes);
    return item;
  }

  remove(id: number): void {
    const item = this.findOne(id);
    this.items.splice(this.items.indexOf(item), 1);
  }
}
