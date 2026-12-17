
  import { defineConfig, createLogger } from 'vite';
  import react from '@vitejs/plugin-react-swc';
  import path from 'path';

  // Suppress missing source map warning from @mediapipe/tasks-vision
  const logger = createLogger();
  const originalWarn = logger.warn.bind(logger);
  logger.warn = (msg, options) => {
    const text = String(msg);
    if (text.includes('Failed to load source map') && text.includes('@mediapipe')) return;
    originalWarn(text, options);
  };

  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "frame-ancestors 'none'",
  };

  export default defineConfig({
    preview: { headers },
    customLogger: logger,
    plugins: [
      react(),
      {
        name: 'cloudflare-static-headers',
        apply: 'build',
        generateBundle() {
          const rules = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`);
          this.emitFile({
            type: 'asset',
            fileName: '_headers',
            source: ['/*', ...rules, ''].join('\n'),
          });
        },
      },
      {
        name: 'allow-local-backend',
        apply: 'serve',
        transformIndexHtml(html) {
          return html.replace("connect-src 'self'", "connect-src 'self' http://localhost:8080 ws://localhost:8080");
        },
      },
    ],
    optimizeDeps: {
      exclude: ['@mediapipe/tasks-vision'],
    },
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
      alias: {
        'class-variance-authority@0.7.1': 'class-variance-authority',
        '@radix-ui/react-slot@1.1.2': '@radix-ui/react-slot',
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      target: 'esnext',
      outDir: 'build',
    },
    server: {
      headers,
      port: 3000,
      open: true,
      proxy: {
        '/viewers': {
          target: 'https://api.study-with-someone.com',
          changeOrigin: true,
        },
      },
    },
  });
