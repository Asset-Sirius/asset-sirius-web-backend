import { NextFunction, Request, RequestHandler, Response } from 'express';
import * as jwtUtil from '../utils/jwt';
import { Action, ModuleKey, PermissionMap, hasPermission } from '../access/permissions';

/** Contexto de acesso do usuário autenticado, recalculado a cada requisição. */
export type AuthContext = {
  userId: string;
  email: string;
  isAdm: boolean;
  profileId: string | null;
  permissions: PermissionMap;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/** Resolve o acesso atual do usuário a partir do banco (null = usuário não existe mais). */
export type AccessResolver = (userId: string) => Promise<AuthContext | null>;

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || Array.isArray(header)) return null;
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

/**
 * Valida o JWT e carrega as permissões atuais do usuário.
 * As permissões NÃO vêm do token: são lidas do banco em toda requisição,
 * assim alterações de perfil/revogação passam a valer imediatamente.
 */
export function createAuthenticate(resolveAccess: AccessResolver): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = extractBearer(req);
    if (!token) return res.status(401).json({ message: 'Missing token' });

    let payload: jwtUtil.TokenPayload;
    try {
      payload = jwtUtil.verify(token);
    } catch (err: any) {
      const expired = err?.name === 'TokenExpiredError';
      return res.status(401).json({ message: expired ? 'Token expired' : 'Invalid token' });
    }

    try {
      const ctx = await resolveAccess(payload.sub);
      if (!ctx) return res.status(401).json({ message: 'User no longer exists' });
      req.auth = ctx;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/** Exige a permissão (módulo, ação). Administradores (is_adm) têm acesso total. */
export function authorize(module: ModuleKey, action: Action): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const ctx = req.auth;
    if (!ctx) return res.status(401).json({ message: 'Not authenticated' });
    if (ctx.isAdm || hasPermission(ctx.permissions, module, action)) return next();
    // eslint-disable-next-line no-console
    console.warn(`[auth][forbidden] userId=${ctx.userId} needs ${module}:${action} - ${req.method} ${req.originalUrl}`);
    return res.status(403).json({ message: `Forbidden: requires ${module}:${action}` });
  };
}

/** Exige que o usuário seja administrador. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.auth) return res.status(401).json({ message: 'Not authenticated' });
  if (!req.auth.isAdm) return res.status(403).json({ message: 'Forbidden: admin only' });
  return next();
}
