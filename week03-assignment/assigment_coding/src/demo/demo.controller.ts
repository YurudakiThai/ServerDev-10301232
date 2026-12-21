import { Controller, Get, Headers, Param, Query } from '@nestjs/common';

// ใบงานตอน 2.3: พิสูจน์ว่าค่าจากเส้นทางและ Query String เป็นข้อความเสมอ
// ไม่ระบุ version จึงยังอยู่ที่ /demo แม้เปิด versioning แล้ว (ใบงานตอน 4.3)
@Controller('demo')
export class DemoController {
  @Get('types/:id')
  showTypes(
    @Param('id') id: unknown,
    @Query('page') page: unknown,
    @Headers('accept-language') lang: string,
  ) {
    return {
      id,
      idType: typeof id,
      page,
      pageType: typeof page,
      acceptLanguage: lang,
    };
  }
}
