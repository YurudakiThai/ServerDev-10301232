import { CreateEquipmentDto } from './create-equipment.dto.js';

// PATCH: ทุกเขตไม่บังคับ
export type UpdateEquipmentDto = Partial<CreateEquipmentDto>;
