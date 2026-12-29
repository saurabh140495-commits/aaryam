import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.amavaysa.com',
  appName: 'Aaryam',
  webDir: 'dist',
  server: {
    url: 'https://aaryam.app',
    cleartext: true,
    androidScheme: 'https',
    allowNavigation: [
      'aaryam.app',
      'www.aaryam.app',
      '*.aaryam.app',
      'aaryam-path-guide.lovable.app',
      '*.lovable.app',
      'lovable.app',
      'lovable.dev',
      'accounts.google.com',
      '*.google.com',
      '*.google.co.in',
      '*.googleapis.com',
      '*.googleusercontent.com',
      '*.gstatic.com',
    ],
  },
  android: {
    overrideUserAgent:
      'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  },
  ios: {
    contentInset: 'automatic',
  },
};

export default config;
