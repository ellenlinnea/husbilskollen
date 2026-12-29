// Färgpalett för Husbilskollen – lugn, tydlig och hög kontrast för enkel läsbarhet i husbilen.

export interface ThemeColors {
  text: string;
  textMuted: string;
  background: string;
  card: string;
  border: string;
  tint: string;
  tintSoft: string;
  tabIconDefault: string;
  tabIconSelected: string;
  statusStandard: string;
  statusStandardBg: string;
  statusZones: string;
  statusZonesBg: string;
  statusStrict: string;
  statusStrictBg: string;
  statusUnverified: string;
  statusUnverifiedBg: string;
}

const Colors: Record<'light' | 'dark', ThemeColors> = {
  light: {
    text: '#16211D',
    textMuted: '#4E5F58',
    background: '#F5F7F5',
    card: '#FFFFFF',
    border: '#DFE5E1',
    tint: '#1E5645',
    tintSoft: '#E6F1ED',
    tabIconDefault: '#7B8A84',
    tabIconSelected: '#1E5645',
    statusStandard: '#1E7E4D',
    statusStandardBg: '#E8F5EE',
    statusZones: '#B4690E',
    statusZonesBg: '#FEF5E7',
    statusStrict: '#C0392B',
    statusStrictBg: '#FDEDEC',
    statusUnverified: '#5B6B68',
    statusUnverifiedBg: '#EEF1F0',
  },
  dark: {
    text: '#F2F6F4',
    textMuted: '#A8B8B1',
    background: '#101614',
    card: '#1A2320',
    border: '#2A3732',
    tint: '#52B797',
    tintSoft: '#1D332B',
    tabIconDefault: '#7C8E87',
    tabIconSelected: '#52B797',
    statusStandard: '#4ADE80',
    statusStandardBg: '#163023',
    statusZones: '#FBBF24',
    statusZonesBg: '#332611',
    statusStrict: '#F87171',
    statusStrictBg: '#361A1A',
    statusUnverified: '#9CAEA8',
    statusUnverifiedBg: '#232D2A',
  },
};

export default Colors;
