// ทุกเขตมี ? เพราะ PATCH ส่งมาเฉพาะส่วนที่ต้องการแก้
export class UpdateBookDto {
  title?: string;
  author?: string;
  category?: string;
  price?: number;
  year?: number;
}
