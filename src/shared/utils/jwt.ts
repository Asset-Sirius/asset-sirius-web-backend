import jwt, { SignOptions } from 'jsonwebtoken';

export type TokenPayload = {
  sub: string; // id do usuário
  email: string;
};

const DEFAULT_EXPIRES_IN = '1h';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET ausente ou muito curto (mínimo 32 caracteres)');
  }
  if (!secret) {
    // eslint-disable-next-line no-console
    console.warn('[jwt] JWT_SECRET não definido - usando segredo de desenvolvimento. NÃO use em produção.');
    return 'dev-only-insecure-secret-change-me-please-0000';
  }
  return secret;
}

function getExpiresIn(): string {
  return process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES_IN;
}

/** Valida a configuração no boot (falha cedo em produção). */
export function assertJwtConfig(): void {
  getSecret();
  expiresInSeconds();
}

export function sign(payload: TokenPayload): string {
  return jwt.sign({ email: payload.email }, getSecret(), {
    subject: payload.sub,
    expiresIn: getExpiresIn() as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

export function verify(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret(), { algorithms: ['HS256'] });
  if (typeof decoded === 'string' || !decoded.sub) {
    throw new Error('Invalid token payload');
  }
  return { sub: String(decoded.sub), email: String((decoded as any).email ?? '') };
}

/** Converte JWT_EXPIRES_IN ('1h', '30m', '45s', '2d' ou segundos) em segundos. */
export function expiresInSeconds(): number {
  const raw = getExpiresIn().trim();
  const match = /^(\d+)\s*([smhd]?)$/.exec(raw);
  if (!match) throw new Error(`JWT_EXPIRES_IN inválido: ${raw}`);
  const value = Number(match[1]);
  const unit = match[2] || 's';
  const factor = { s: 1, m: 60, h: 3600, d: 86400 }[unit as 's' | 'm' | 'h' | 'd'];
  return value * factor;
}
