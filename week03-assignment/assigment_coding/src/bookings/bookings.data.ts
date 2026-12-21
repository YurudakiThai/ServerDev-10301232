export const ROOMS = ['R301', 'R302', 'R401', 'R402'] as const;
export type Room = (typeof ROOMS)[number];

export type Booking = {
  id: number;
  room: Room;
  bookedBy: string;
  date: string;
  startHour: number;
  hours: number;
};

export const bookings: Booking[] = [
  {
    id: 1,
    room: 'R301',
    bookedBy: 'Somchai Jaidee',
    date: '2026-12-07',
    startHour: 9,
    hours: 2,
  },
  {
    id: 2,
    room: 'R301',
    bookedBy: 'Malee Srisuk',
    date: '2026-12-07',
    startHour: 13,
    hours: 3,
  },
  {
    id: 3,
    room: 'R302',
    bookedBy: 'Anucha Promma',
    date: '2026-12-07',
    startHour: 10,
    hours: 1,
  },
  {
    id: 4,
    room: 'R401',
    bookedBy: 'Pawina Sukcharoen',
    date: '2026-12-08',
    startHour: 8,
    hours: 4,
  },
  {
    id: 5,
    room: 'R401',
    bookedBy: 'Somchai Jaidee',
    date: '2026-12-08',
    startHour: 14,
    hours: 2,
  },
  {
    id: 6,
    room: 'R402',
    bookedBy: 'Sirin Jaingam',
    date: '2026-12-08',
    startHour: 9,
    hours: 3,
  },
  {
    id: 7,
    room: 'R302',
    bookedBy: 'Thanakrit Wongruang',
    date: '2026-12-09',
    startHour: 15,
    hours: 2,
  },
  {
    id: 8,
    room: 'R301',
    bookedBy: 'Malee Srisuk',
    date: '2026-12-09',
    startHour: 8,
    hours: 1,
  },
  {
    id: 9,
    room: 'R402',
    bookedBy: 'Anucha Promma',
    date: '2026-12-10',
    startHour: 16,
    hours: 2,
  },
  {
    id: 10,
    room: 'R401',
    bookedBy: 'Sirin Jaingam',
    date: '2026-12-10',
    startHour: 11,
    hours: 3,
  },
];
