import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cadence.workout',
  appName: 'Cadence',
  webDir: 'dist',
  backgroundColor: '#0A0D0E',
  android: {
    backgroundColor: '#0A0D0E',
    allowMixedContent: false,
  },
};

export default config;
