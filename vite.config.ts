import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
  },
  build: {
    // 生产构建优化
    rollupOptions: {
      output: {
        // 代码分割策略
        manualChunks: {
          // 核心业务代码
          'vendor': ['react', 'react-dom', 'react-router-dom'],
          // 开发/测试工具单独打包（可被tree-shaking）
          'dev-tools': [
            './src/pages/testing',
            './src/pages/database-viewer',
          ],
        },
      },
    },
    // 移除console.log (生产环境)
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
});
