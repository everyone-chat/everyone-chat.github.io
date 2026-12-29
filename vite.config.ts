import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 주소: https://everyone-chat.github.io (루트에서 서비스)
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  // 그림 파일 캐시 무효화용 (배포마다 바뀜)
  define: { __ASSET_V__: JSON.stringify(Date.now().toString(36)) },
})
