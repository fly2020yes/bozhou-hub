import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// 浏览器端 AI 工具从 jsDelivr 加载与本地依赖同版本的 ONNX Runtime WASM
const ortVersion = JSON.parse(readFileSync(new URL('./node_modules/onnxruntime-web/package.json', import.meta.url), 'utf8')).version;

export default defineConfig({
  plugins: [react()],
  define: { __ORT_VERSION__: JSON.stringify(ortVersion) },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false
  }
});
