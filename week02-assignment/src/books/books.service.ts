import { Injectable, NotFoundException } from '@nestjs/common';
import { Book, books } from './books.data.js';
import { paginate } from '../common/pagination.js';

@Injectable()
export class BooksService {
  // คัดลอกลึก (structuredClone) ไม่ใช่ [...books] เพราะ PATCH แก้อ็อบเจกต์ข้างใน
  // ถ้าคัดลอกตื้น ข้อมูลตั้งต้นจะถูกแก้ไปด้วยและรั่วไปยังชุดทดสอบถัดไป
  private items: Book[] = structuredClone(books);
  private nextId = 11;

  findAll(category: string | undefined, page: number, limit: number) {
    const filtered = category
      ? this.items.filter((b) => b.category === category)
      : this.items;
    return paginate(filtered, page, limit);
  }

  search(keyword: string) {
    const k = keyword.toLowerCase();
    return this.items.filter((b) =>
      `${b.title} ${b.author}`.toLowerCase().includes(k),
    );
  }

  findOne(id: number): Book {
    const book = this.items.find((b) => b.id === id);
    if (!book) {
      throw new NotFoundException(`ไม่พบหนังสือรหัส ${id}`);
    }
    return book;
  }

  create(input: Omit<Book, 'id'>): Book {
    const book: Book = { id: this.nextId++, ...input };
    this.items.push(book);
    return book;
  }

  // เรียก findOne ก่อน จึงได้ 404 แบบเดียวกันทุกเส้นทางโดยไม่ต้องเขียนซ้ำ
  update(id: number, changes: Partial<Omit<Book, 'id'>>): Book {
    const book = this.findOne(id);
    Object.assign(book, changes);
    return book;
  }

  remove(id: number): void {
    const book = this.findOne(id);
    this.items.splice(this.items.indexOf(book), 1);
  }
}
