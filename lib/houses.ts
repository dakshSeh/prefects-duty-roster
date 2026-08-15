export type HouseName = 'Topaz' | 'Sapphire' | 'Ruby' | 'Emerald';

export interface House {
  name: HouseName;
  color: string;
  colorLight: string;
  colorDark: string;
  colorBg: string;
}

export const HOUSES: Record<HouseName, House> = {
  Topaz: {
    name: 'Topaz',
    color: '#EAB308',
    colorLight: '#FDE68A',
    colorDark: '#A16207',
    colorBg: '#FEFCE8',
  },
  Sapphire: {
    name: 'Sapphire',
    color: '#3B82F6',
    colorLight: '#93C5FD',
    colorDark: '#1D4ED8',
    colorBg: '#EFF6FF',
  },
  Ruby: {
    name: 'Ruby',
    color: '#EF4444',
    colorLight: '#FCA5A5',
    colorDark: '#B91C1C',
    colorBg: '#FEF2F2',
  },
  Emerald: {
    name: 'Emerald',
    color: '#10B981',
    colorLight: '#6EE7B7',
    colorDark: '#047857',
    colorBg: '#ECFDF5',
  },
};

export const HOUSE_NAMES: HouseName[] = ['Topaz', 'Sapphire', 'Ruby', 'Emerald'];
