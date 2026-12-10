
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.exexevil.xedo',
  appName: 'Xedo',
  webDir: 'dist',
  bundledWebRuntime: false,
};

export default config;

{
  "name": "xedoplayer",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "start": "node server.ts",
    "build": "vite build",
    "build:cpp": "make -C cpp all test",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js cpp/build",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@capacitor/core": "^9.1.1",
    "@capacitor/android": "^9.1.1",
    "@google/genai": "^1.0.0",
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^7.3.0",
    "express": "^4.21.2",
    "dotenv": "^17.2.3"
  },
  "devDependencies": {
    "@capacitor/cli": "^9.1.1",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "vite-plugin-pwa": "^2.0.0"
  }
}

