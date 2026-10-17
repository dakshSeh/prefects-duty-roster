export const SECTION_ORDER = ['Upper Corridors', 'Lower Corridors', 'Mess Duties', 'Outdoors'] as const;

export const INITIAL_LOCATIONS: Record<string, string[]> = {
  'Upper Corridors': [
    'IFO 8thC', 'IFO 8thA', 'IFO 7thC', 'IFO 6thC', 'IFO 6thB',
    'IFO 5thC', 'IFO 5thB', 'IFO 4thB', 'IFO 3rdA', 'RAMP'
  ],
  'Lower Corridors': [
    'Main Entrance', 'Below Stairs Near AV', 'Central Lawn', 'IFO 12th C',
    "Outside Girls' Washroom", 'IFO 11th C', 'IFO Stage',
    'IFO Water Cooler (10thC)', 'IFO 9th D', "Outside Boys' Washroom",
    'IFO 9th B', 'Below Stairs 9th A'
  ],
  'Mess Duties': [
    'Mess Entrance', 'Lemonade Table', 'Drums/Buckets',
    'Right Side of Tables', 'Left Side of Tables', 'Mess Exit'
  ],
  'Outdoors': [
    'Line of Juniors Outside Junior Wing', 'Line of Seniors'
  ],
};

export const NAMES_POOL = [
  'Diksha', 'Aman', 'Priyam', 'Prachi', 'Nidhi', 'Jaiom', 'Vanshika',
  'Revanth', 'Tanuj', 'Kinjal', 'Divyansh', 'Saksham', 'Ditisha',
  'Urvashi', 'Anushree', 'Naroish', 'Radhika', 'Jaitesh', 'Yanishka',
  'Yash', 'Naitik', 'Priyanshu', 'Rachit', 'Kashvi', 'Anshika',
  'Chander', 'Simran', 'Saumya', 'Ishita', 'Siya', 'Tejal', 'Dhruv',
  'Vibhuti', 'Darika', 'Nishu', 'Aryaveer', 'Geneus'
];

import type { SpecialRole } from './roles';

export interface DutyAssignment {
  id?: string;
  section: string;
  location: string;
  prefect_name: string;
  sort_order: number;
  special_role?: SpecialRole | null;
}

export function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRandomAssignments(): DutyAssignment[] {
  const shuffledNames = shuffle(NAMES_POOL);
  const assignments: DutyAssignment[] = [];
  let nameIdx = 0;

  for (const section of SECTION_ORDER) {
    const locations = INITIAL_LOCATIONS[section];
    locations.forEach((location, sortOrder) => {
      assignments.push({
        section,
        location,
        prefect_name: shuffledNames[nameIdx % shuffledNames.length],
        sort_order: sortOrder,
      });
      nameIdx++;
    });
  }

  return assignments;
}
