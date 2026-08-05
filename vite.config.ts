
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

  export default defineConfig({
    customLogger: logger,
    plugins: [react()],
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
