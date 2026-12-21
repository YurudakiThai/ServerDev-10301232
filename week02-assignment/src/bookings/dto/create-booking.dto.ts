import { BodyRules } from '../../common/body-validator.js';
import { ROOMS, Room } from '../bookings.data.js';

export class CreateBookingDto {
  room: Room;
  bookedBy: string;
  date: string;
  startHour: number;
  hours: number;
}

// ขอบเขตตามตารางของโจทย์ที่ 3
export const BOOKING_RULES: BodyRules = {
  room: { kind: 'choice', values: ROOMS },
  bookedBy: { kind: 'text', min: 1, max: 80 },
  date: { kind: 'date' },
  startHour: { kind: 'int', min: 8, max: 18 },
  hours: { kind: 'int', min: 1, max: 4 },
};
