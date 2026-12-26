import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ironlog.workoutpwa',
  appName: 'IronLog',
  webDir: 'dist',
  backgroundColor: '#0B0D10',
  android: {
    backgroundColor: '#0B0D10',
    allowMixedContent: false,
  },
};

export default config;
