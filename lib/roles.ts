export type SpecialRole = 'Drumbeat' | 'Command' | 'Pledge';

export interface RoleConfig {
  id: SpecialRole;
  name: string;
  symbol: string;
  shortLabel: string;
  description: string;
  color: string;
  colorLight: string;
  colorDark: string;
  colorBg: string;
  borderColor: string;
}

export const SPECIAL_ROLES: Record<SpecialRole, RoleConfig> = {
  Drumbeat: {
    id: 'Drumbeat',
    name: 'Drumbeat',
    symbol: '🥁',
    shortLabel: 'Drumbeat',
    description: 'Directs the ceremonial drumbeat cadence for assembly marching and discipline',
    color: '#7C3AED',       // Royal Violet / Purple
    colorLight: '#DDD6FE',
    colorDark: '#5B21B6',
    colorBg: '#F5F3FF',
    borderColor: '#C4B5FD',
  },
  Command: {
    id: 'Command',
    name: 'Command',
    symbol: '📢',
    shortLabel: 'Command',
    description: 'Issues the official parade commands and coordinates student body assembly',
    color: '#EA580C',       // Vivid Flame Orange
    colorLight: '#FED7AA',
    colorDark: '#9A3412',
    colorBg: '#FFF7ED',
    borderColor: '#FDBA74',
  },
  Pledge: {
    id: 'Pledge',
    name: 'Pledge',
    symbol: '✋',
    shortLabel: 'Pledge',
    description: 'Leads the student body and prefectorial council in reciting the school pledge',
    color: '#C026D3',       // Radiant Magenta / Fuchsia
    colorLight: '#F5D0FE',
    colorDark: '#86198F',
    colorBg: '#FDF4FF',
    borderColor: '#F0ABFC',
  },
};

export const ROLE_LIST: SpecialRole[] = ['Drumbeat', 'Command', 'Pledge'];
