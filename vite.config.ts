import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({
  base:'/puzzle-game-app/',
  plugins:[react(),VitePWA({
    registerType:'autoUpdate',
    manifest:{name:'Puzzle Club',short_name:'Puzzles',theme_color:'#f6f7f5',background_color:'#f6f7f5',display:'standalone',start_url:'/puzzle-game-app/',scope:'/puzzle-game-app/',icons:[{src:'/puzzle-game-app/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any maskable'}]},
    workbox:{globPatterns:['**/*.{js,css,html,svg,woff2}']}
  })],
  test:{environment:'jsdom'}
});