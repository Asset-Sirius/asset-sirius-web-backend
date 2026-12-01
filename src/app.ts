import express from 'express';
import { json } from 'express';
import cors from 'cors';
import authModule from './modules/auth';
import profileRoutes from './modules/profiles/controller/profile.controller';
import userRoutes from './modules/users/controller/user.controller';
import { errorHandler } from './shared/middleware/errorHandler';
import pool from './db';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(json({ limit: '100kb' }));

  // enable CORS; allow specific origin via FRONTEND_ORIGIN or allow all for development
  const origin = process.env.FRONTEND_ORIGIN || '*';
  app.use(cors({ origin }));

  // rotas públicas: /api/auth/login, /api/health
  // rotas protegidas (JWT + permissão): /api/auth/register, /api/auth/me, /api/profiles, /api/users
  app.use('/api/auth', authModule);
  app.use('/api/profiles', profileRoutes);
  app.use('/api/users', userRoutes);

  // health route that actually tests DB connectivity
  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.status(200).json({ status: 'ok', db: 'connected' });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Falha ao consultar o banco:', (err as Error).message);
      res.status(500).json({ status: 'error', db: 'unreachable' });
    }
  });

  app.use(errorHandler);

  return app;
}

export default createApp;
