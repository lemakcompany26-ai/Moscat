
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moscat.app',
  appName: 'MOSCAT',
  webDir: 'dist',
  backgroundColor: '#0b0711',

  android: {
    allowMixedContent: false
  },

  plugins: {
    CapacitorPasskey: {
      origin: 'https://moscat.vercel.app',
      autoShim: true,
      domains: ['moscat.vercel.app']
    },

    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: '#0b0711',
      showSpinner: false
    },

    StatusBar: {
      backgroundColor: '#0b0711',
      style: 'Dark'
    }
  }
};

export default config;
