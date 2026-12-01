import { NextFunction, Request, RequestHandler, Response } from 'express';
import { HttpError } from '../errors/httpError';

/** Encaminha erros de handlers async para o errorHandler (Express 4 não faz isso sozinho). */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  // JSON malformado no body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  // eslint-disable-next-line no-console
  console.error(`[error] ${req.method} ${req.originalUrl} - message=${err?.message} stack=${err?.stack}`);
  return res.status(500).json({ message: 'Internal server error' });
}
