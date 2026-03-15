import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.varshatextile.app',
  appName: 'Easwar Textile',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true, // For development only - remove in production
  },
  plugins: {
    Storage: {
      group: 'com.varshatextile.app',
    },
  },
};

export default config;
