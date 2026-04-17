import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Canários',
  slug: 'canariosapp',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.canariosapp.mobile',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/icon.png',
      backgroundColor: '#ffffff',
    },
    package: 'com.canariosapp.mobile',
  },
  web: {
    favicon: './assets/icon.png',
  },
  plugins: [
    'expo-notifications',
    [
      'expo-camera',
      {
        cameraPermission: 'Permita acesso à câmera para escanear QR de anilhas.',
      },
    ],
  ],
  scheme: 'canariosapp',
};

export default config;
