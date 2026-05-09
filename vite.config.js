import { defineConfig } from 'vite';

/**
 * Vite 配置：Phaser 3 使用 ES 模块，无需特殊插件即可开发。
 */
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'esnext',
    sourcemap: true,
  },
});
