import { BodyRules } from '../../common/body-validator.js';
import {
  EQUIPMENT_STATUSES,
  EQUIPMENT_TYPES,
  EquipmentStatus,
  EquipmentType,
} from '../equipments.data.js';

export class CreateEquipmentDto {
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  pricePerDay: number;
  year: number;
}

// ขอบเขตตามตารางของโจทย์ที่ 1
export const EQUIPMENT_RULES: BodyRules = {
  name: { kind: 'text', min: 1, max: 120 },
  type: { kind: 'choice', values: EQUIPMENT_TYPES },
  status: { kind: 'choice', values: EQUIPMENT_STATUSES },
  pricePerDay: { kind: 'int', min: 0, max: 5000 },
  year: { kind: 'int', min: 2550, max: 2569 },
};
