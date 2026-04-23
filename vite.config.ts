import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import {defineConfig, loadEnv} from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

function serveBuiltHtml() {
  return {
    name: 'serve-built-html',
    configureServer(server) {
      server.middlewares.use('/download-html', (req, res) => {
        const file = path.resolve(__dirname, 'dist/index.html');
        if (fs.existsSync(file)) {
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('Content-Disposition', 'attachment; filename="calendario-app.html"');
          fs.createReadStream(file).pipe(res);
        } else {
          res.statusCode = 404;
          res.end('Arquivo nao encontrado. O sistema ainda esta compilando, tente novamente em alguns segundos.');
        }
      });
    }
  }
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const isProd = mode === 'production';
  
  return {
    plugins: [
      react(), 
      tailwindcss(),
      isProd ? viteSingleFile() : null,
      serveBuiltHtml()
    ].filter(Boolean),
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
