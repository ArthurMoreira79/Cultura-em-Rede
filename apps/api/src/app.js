import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { supabaseConfigReady } from './lib/supabase.js';
import authRoutes from './routes/auth.js';
import postsRoutes from './routes/posts.js';
import profilesRoutes from './routes/profiles.js';
import uploadRoutes from './routes/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../../web');

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true
    })
  );

  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'cultura-em-rede-api',
      supabaseConfigured: supabaseConfigReady()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/profiles', profilesRoutes);
  app.use('/api/posts', postsRoutes);
  app.use('/api/upload', uploadRoutes);

  // Serve o frontend estático do monorepo
  app.use(express.static(webRoot));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(webRoot, 'index.html'));
  });

  // Tratamento centralizado de erros
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({
      error: err.message || 'Erro interno no servidor.'
    });
  });

  return app;
}
