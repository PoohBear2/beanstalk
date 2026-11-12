import { useColorScheme } from 'react-native';

const light = {
  bg: '#FFF9F0', card: '#FFFFFF', ink: '#1F2A24', inkSoft: '#5E6B63', line: '#E9E2D6',
  primary: '#2FA86B', primaryInk: '#FFFFFF', primarySoft: '#E3F5EA',
  sun: '#FFB23F', sunSoft: '#FFF0D6', notice: '#C8591F', noticeSoft: '#FDE9DD',
};
const dark: typeof light = {
  bg: '#121814', card: '#1C2520', ink: '#F2F5F0', inkSoft: '#A7B3AB', line: '#2B3630',
  primary: '#4CC98A', primaryInk: '#0C1410', primarySoft: '#1E3528',
  sun: '#FFC466', sunSoft: '#3A2E17', notice: '#FF9A66', noticeSoft: '#3A2418',
};
export type Colors = typeof light;
export const space = { xs: 4, s: 8, m: 16, l: 24, xl: 36 } as const;
/** Widest the content column gets; on an iPad it sits centred with space either side. */
export const CONTENT_MAX = 600;
export const radius = { s: 12, m: 20, l: 28, pill: 999 } as const;
/** Rounded system face on iOS; platform default elsewhere. */
export const font = { rounded: 'ui-rounded' } as const;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
