import { Injectable, NotFoundException } from '@nestjs/common';
import { Booking, Room, bookings } from './bookings.data.js';
import { paginate } from '../common/pagination.js';

export type BookingFilter = { room?: Room; date?: string };

@Injectable()
export class BookingsService {
  private items: Booking[] = structuredClone(bookings);
  private nextId = 11;

  // ส่ง room และ date มาพร้อมกันได้ ต้องผ่านทั้งสองเงื่อนไข (AND)
  findAll(filter: BookingFilter, page: number, limit: number) {
    const filtered = this.items.filter(
      (b) =>
        (!filter.room || b.room === filter.room) &&
        (!filter.date || b.date === filter.date),
    );
    return paginate(filtered, page, limit);
  }

  // ค้นจากชื่อผู้จอง ไม่แยกตัวพิมพ์ใหญ่เล็ก
  search(keyword: string) {
    const k = keyword.toLowerCase();
    return this.items.filter((b) => b.bookedBy.toLowerCase().includes(k));
  }

  findOne(id: number): Booking {
    const item = this.items.find((b) => b.id === id);
    if (!item) {
      throw new NotFoundException(`ไม่พบการจองรหัส ${id}`);
    }
    return item;
  }

  create(input: Omit<Booking, 'id'>): Booking {
    const item: Booking = { id: this.nextId++, ...input };
    this.items.push(item);
    return item;
  }

  update(id: number, changes: Partial<Omit<Booking, 'id'>>): Booking {
    const item = this.findOne(id);
    Object.assign(item, changes);
    return item;
  }

  remove(id: number): void {
    const item = this.findOne(id);
    this.items.splice(this.items.indexOf(item), 1);
  }
}
