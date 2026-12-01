import { Router, Request, Response } from 'express';
import { authService, authenticate } from '../../../container';
import { authorize } from '../../../shared/middleware/auth';
import { asyncHandler } from '../../../shared/middleware/errorHandler';
import { RegisterRequest } from '../dto/register.request';
import { LoginRequest } from '../dto/login.request';

const router = Router();

// Cadastro de usuários: exige estar logado com permissão employees:create
router.post(
  '/register',
  authenticate,
  authorize('employees', 'create'),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as RegisterRequest;
    if (!body || !body.email || !body.password) {
      const keys = req.body && typeof req.body === 'object' ? Object.keys(req.body).join(',') : 'none';
      console.warn(`[auth][register] bad request - missing email or password - bodyKeys=${keys}`);
      return res.status(400).json({ message: 'Missing email or password' });
    }

    console.log(`[auth][register] incoming request - time=${new Date().toISOString()} by=${req.auth!.userId} email=${body.email} password=***`);
    const out = await authService.register(body);
    console.log(`[auth][register] success - userId=${out.user.id}`);
    return res.status(201).json(out);
  }),
);

router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as LoginRequest;
    if (!body || !body.email || !body.password) {
      const keys = req.body && typeof req.body === 'object' ? Object.keys(req.body).join(',') : 'none';
      console.warn(`[auth][login] bad request - missing email or password - bodyKeys=${keys}`);
      return res.status(400).json({ message: 'Missing email or password' });
    }

    console.log(`[auth][login] incoming request - time=${new Date().toISOString()} email=${body.email} password=***`);
    try {
      const out = await authService.login(body);
      console.log(`[auth][login] success - userId=${out.user.id}`);
      return res.status(200).json(out);
    } catch (err: any) {
      console.warn(`[auth][login] failed - email=${body.email} message=${err?.message}`);
      throw err;
    }
  }),
);

// Dados e permissões atuais do usuário logado (usado pelo frontend para restaurar a sessão)
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    return res.status(200).json({ user: await authService.me(req.auth!.userId) });
  }),
);

export default router;
