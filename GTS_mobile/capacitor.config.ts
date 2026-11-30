import type { CapacitorConfig } from '@capacitor/cli';

const isDev = process.env.CAP_ENV === 'dev';
const serverUrl =
  process.env.CAPACITOR_SERVER_URL ||
  (isDev ? 'http://localhost:3001' : 'https://app.gametablesync.com');

const config: CapacitorConfig = {
  appId: 'com.gametablesync.app',
  appName: 'GameTableSync',
  webDir: 'www',
  server: {
    url: serverUrl,
    cleartext: isDev,
    allowNavigation: [
      'app.gametablesync.com',
      '*.gametablesync.com',
      ...(isDev ? ['localhost', '127.0.0.1', '10.0.2.2'] : []),
    ],
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#0f100c',
    preferredContentMode: 'mobile',
  },
  android: {
    backgroundColor: '#0f100c',
    allowMixedContent: isDev,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: '#0f100c',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0f100c',
      overlaysWebView: false,
    },
  },
};

export default config;
