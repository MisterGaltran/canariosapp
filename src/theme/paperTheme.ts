import { MD3LightTheme, MD3DarkTheme, configureFonts } from 'react-native-paper';

const fontConfig = {
  displayLarge: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 57, lineHeight: 64, letterSpacing: -0.25 },
  displayMedium: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 45, lineHeight: 52, letterSpacing: 0 },
  displaySmall: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 36, lineHeight: 44, letterSpacing: 0 },
  headlineLarge: { fontFamily: 'System', fontWeight: '700' as const, fontSize: 32, lineHeight: 40, letterSpacing: 0 },
  headlineMedium: { fontFamily: 'System', fontWeight: '700' as const, fontSize: 28, lineHeight: 36, letterSpacing: 0 },
  headlineSmall: { fontFamily: 'System', fontWeight: '700' as const, fontSize: 24, lineHeight: 32, letterSpacing: 0 },
  titleLarge: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 22, lineHeight: 28, letterSpacing: 0 },
  titleMedium: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 16, lineHeight: 24, letterSpacing: 0.15 },
  titleSmall: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelLarge: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelMedium: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
  labelSmall: { fontFamily: 'System', fontWeight: '600' as const, fontSize: 11, lineHeight: 16, letterSpacing: 0.5 },
  bodyLarge: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 16, lineHeight: 24, letterSpacing: 0.5 },
  bodyMedium: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.25 },
  bodySmall: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
  default: { fontFamily: 'System', fontWeight: '400' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.25 },
};

const fonts = configureFonts({ config: fontConfig });

export const canariosLightTheme = {
  ...MD3LightTheme,
  roundness: 12,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#D9A404',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFE8A3',
    onPrimaryContainer: '#3E2F00',
    secondary: '#5B8C3E',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D9EEC1',
    onSecondaryContainer: '#1F3A10',
    tertiary: '#8B5A2B',
    background: '#FFFBF0',
    surface: '#FFFFFF',
    surfaceVariant: '#F5EEDC',
    error: '#B3261E',
  },
  fonts,
};

export const canariosDarkTheme = {
  ...MD3DarkTheme,
  roundness: 12,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#F2C24A',
    onPrimary: '#3E2F00',
    primaryContainer: '#5A4100',
    onPrimaryContainer: '#FFE8A3',
    secondary: '#A8D185',
    onSecondary: '#0F2404',
    secondaryContainer: '#2F4A1C',
    onSecondaryContainer: '#D9EEC1',
    tertiary: '#D2A574',
    background: '#1A1612',
    surface: '#231E18',
    surfaceVariant: '#2C261F',
    error: '#FF6F66',
  },
  fonts,
};

export type CanariosTheme = typeof canariosLightTheme;
