import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.puzzleclub.app',
  appName: 'Puzzle Club',
  webDir: 'dist',
  bundledWebRuntime: false,
  ios: {
    contentInset: 'automatic'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
