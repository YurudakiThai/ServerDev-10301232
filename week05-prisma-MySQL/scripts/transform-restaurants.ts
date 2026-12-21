/**
 * แปลงไฟล์ต้นฉบับของ ททท. (restaurant.json — คีย์ภาษาอังกฤษตัวพิมพ์ใหญ่)
 * ให้เป็นรูปที่ seed-restaurants.ts ใช้ (คีย์ camelCase) และแยกช่องทางติดต่อออกมา
 *
 * วิธีรัน: bun scripts/transform-restaurants.ts [path/ของ/restaurant.json]
 * ค่าเริ่มต้นอ่านจาก process.env.RAW_RESTAURANTS หรือ ../restaurant.json
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Raw = Record<string, unknown>;

type SeedRow = {
  tatPlaceId: string;
  nameTh: string;
  nameEn: string | null;
  address: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  highlight: string | null;
  recommendFood: string | null;
  openingNote: string | null;
  acceptsCredit: boolean;
  acceptsCash: boolean;
  region: string;
  province: string;
  district: string;
  foodTypes: string[];
  michelinAwards: { year: number; level: string | null }[];
};

type ContactRow = {
  tatPlaceId: string;
  instagram: string | null;
  line: string | null;
  tiktok: string | null;
  youtube: string | null;
};

const here = dirname(fileURLToPath(import.meta.url));
const input =
  process.argv[2] ??
  process.env.RAW_RESTAURANTS ??
  resolve(here, '../../restaurant.json');

const textOf = (v: unknown): string => (v == null ? '' : String(v).trim());
const orNull = (v: unknown): string | null => textOf(v) || null;

// ไฟล์ต้นฉบับห่ออาเรย์ไว้ในคีย์เดียวชื่อ long SQL — หาอาเรย์ตัวแรกในไฟล์
// ค่า "-" คือไม่มีข้อมูล (เช่นช่องทางติดต่อ) ไม่ใช่ค่าจริง
const cleanContact = (v: unknown): string | null => {
  const s = textOf(v);
  return s && s !== '-' ? s : null;
};

const parseLocation = (v: unknown): { lat: number | null; lng: number | null } => {
  const s = textOf(v);
  const [a, b] = s.split(',').map((x) => Number(x.trim()));
  return Number.isFinite(a) && Number.isFinite(b)
    ? { lat: a, lng: b }
    : { lat: null, lng: null };
};

const parseAwards = (v: unknown): { year: number; level: string | null }[] => {
  const s = textOf(v);
  if (!s) return [];
  return s
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [y, ...rest] = part.split(':');
      return { year: Number(y.trim()), level: rest.join(':').trim() || null };
    })
    .filter((a) => Number.isInteger(a.year));
};

const raw = JSON.parse(await readFile(input, 'utf8')) as unknown;
const all: Raw[] = Array.isArray(raw)
  ? (raw as Raw[])
  : (Object.values(raw as Record<string, unknown>)[0] as Raw[]);

// ตัด 3 ระเบียนที่ไม่มีข้อมูลพื้นที่ (ใบงาน: 13,035 → 13,032)
const kept = all.filter(
  (r) => textOf(r.REGION_NAME_TH) && textOf(r.PROVINCE_NAME_TH) && textOf(r.DISTRICT_NAME_TH),
);

const rows: SeedRow[] = kept.map((r) => {
  const loc = parseLocation(r.PLACE_LOCATION);
  const foodTypes = [
    ...new Set(
      textOf(r.FOOD_TYPE_LABEL)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  return {
    tatPlaceId: textOf(r.PLACE_ID),
    nameTh: textOf(r.PLACE_NAME_TH),
    nameEn: orNull(r.PLACE_NAME_EN),
    address: orNull(r.PLACE_ADDRESS),
    postcode: orNull(r.PLACE_POSTCODE),
    latitude: loc.lat,
    longitude: loc.lng,
    phone: orNull(r.PLACE_PHONE),
    email: orNull(r.PLACE_EMAIL),
    website: orNull(r.PLACE_WEBSITE),
    facebook: orNull(r.PLACE_FACEBOOK),
    highlight: orNull(r.PLACE_HILIGHT),
    recommendFood: orNull(r.PLACE_RECOMMEND_FOOD),
    openingNote: orNull(r.PLACE_REMARK),
    acceptsCredit: textOf(r.PLACE_CREDIT) === 'y',
    acceptsCash: textOf(r.PLACE_CASH) === 'y',
    region: textOf(r.REGION_NAME_TH),
    province: textOf(r.PROVINCE_NAME_TH),
    district: textOf(r.DISTRICT_NAME_TH),
    foodTypes,
    michelinAwards: parseAwards(r.MICHELIN_DATA),
  };
});

const contacts: ContactRow[] = kept
  .map((r) => ({
    tatPlaceId: textOf(r.PLACE_ID),
    instagram: cleanContact(r.PLACE_INSTAGRAM),
    line: cleanContact(r.PLACE_LINE),
    tiktok: cleanContact(r.PLACE_TIKTOK),
    youtube: cleanContact(r.PLACE_YOUTUBE),
  }))
  .filter((c) => c.instagram || c.line || c.tiktok || c.youtube);

const outDir = resolve(here, '../prisma');
await writeFile(resolve(outDir, 'restaurants.json'), JSON.stringify(rows));
await writeFile(resolve(outDir, 'restaurants-contacts.json'), JSON.stringify(contacts));

console.log('ระเบียนต้นฉบับ', all.length, '→ คงไว้', rows.length);
console.log('ช่องทางติดต่อ', contacts.length, 'ร้าน');
