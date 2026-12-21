export const MENU_CATEGORIES = ['rice', 'noodle', 'drink', 'dessert'] as const;
export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export type Menu = {
  id: number;
  name: string;
  shop: string;
  category: MenuCategory;
  price: number;
  spicyLevel: number;
};

export const menus: Menu[] = [
  {
    id: 1,
    name: 'ข้าวกะเพราหมูสับไข่ดาว',
    shop: 'ร้านป้าแดง',
    category: 'rice',
    price: 50,
    spicyLevel: 4,
  },
  {
    id: 2,
    name: 'ข้าวมันไก่',
    shop: 'ร้านเฮียตี๋',
    category: 'rice',
    price: 45,
    spicyLevel: 1,
  },
  {
    id: 3,
    name: 'ข้าวผัดปู',
    shop: 'ร้านป้าแดง',
    category: 'rice',
    price: 70,
    spicyLevel: 0,
  },
  {
    id: 4,
    name: 'ก๋วยเตี๋ยวต้มยำ',
    shop: 'ร้านลุงชัย',
    category: 'noodle',
    price: 50,
    spicyLevel: 3,
  },
  {
    id: 5,
    name: 'บะหมี่เกี๊ยวหมูแดง',
    shop: 'ร้านลุงชัย',
    category: 'noodle',
    price: 55,
    spicyLevel: 0,
  },
  {
    id: 6,
    name: 'ผัดไทยกุ้งสด',
    shop: 'ร้านเฮียตี๋',
    category: 'noodle',
    price: 65,
    spicyLevel: 1,
  },
  {
    id: 7,
    name: 'ชาไทยเย็น',
    shop: 'Coffee Corner',
    category: 'drink',
    price: 35,
    spicyLevel: 0,
  },
  {
    id: 8,
    name: 'Americano',
    shop: 'Coffee Corner',
    category: 'drink',
    price: 45,
    spicyLevel: 0,
  },
  {
    id: 9,
    name: 'บัวลอยไข่หวาน',
    shop: 'ร้านขนมแม่มาลี',
    category: 'dessert',
    price: 30,
    spicyLevel: 0,
  },
  {
    id: 10,
    name: 'ข้าวเหนียวมะม่วง',
    shop: 'ร้านขนมแม่มาลี',
    category: 'dessert',
    price: 60,
    spicyLevel: 0,
  },
];
