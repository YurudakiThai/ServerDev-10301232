import { BodyRules } from '../../common/body-validator.js';
import { MENU_CATEGORIES, MenuCategory } from '../menus.data.js';

export class CreateMenuDto {
  name: string;
  shop: string;
  category: MenuCategory;
  price: number;
  spicyLevel: number;
}

// ขอบเขตตามตารางของโจทย์ที่ 2
export const MENU_RULES: BodyRules = {
  name: { kind: 'text', min: 1, max: 120 },
  shop: { kind: 'text', min: 1, max: 60 },
  category: { kind: 'choice', values: MENU_CATEGORIES },
  price: { kind: 'int', min: 10, max: 500 },
  spicyLevel: { kind: 'int', min: 0, max: 5 },
};
