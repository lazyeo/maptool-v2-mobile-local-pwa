import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'nz.all2h.zoneplanner',
  appName: 'Zone Planner',
  webDir: 'www',
  backgroundColor: '#f3efe8',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#f3efe8',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#f3efe8'
    },
    Keyboard: {
      resize: 'body'
    }
  },
  ios: {
    contentInset: 'automatic',
    scrollEnabled: true
  },
  android: {
    backgroundColor: '#f3efe8'
  }
};

export default config;
