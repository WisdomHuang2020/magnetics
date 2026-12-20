import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const entry = (name) => fileURLToPath(new URL(name, import.meta.url));

// 四个页面保持原有 URL 不变：线上 nginx 的登录管控、入口 SSO、robots/sitemap
// 都按这些路径工作，工程化只改源码组织方式，不改对外契约。
export default defineConfig({
  root: '.',
  base: '/',
  publicDir: 'public',
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 5181,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        index: entry('index.html'),
        tool: entry('tool.html'),
        guide: entry('guide.html'),
        notfound: entry('404.html'),
      },
    },
  },
});
