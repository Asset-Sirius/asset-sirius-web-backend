import { Router } from 'express';
import { authenticate, userService } from '../../../container';
import { authorize } from '../../../shared/middleware/auth';
import { asyncHandler } from '../../../shared/middleware/errorHandler';

const router = Router();
router.use(authenticate);

router.get('/', authorize('employees', 'view'), asyncHandler(async (_req, res) => {
  res.json(await userService.list());
}));

router.get('/profile-options', authorize('employees', 'view'), asyncHandler(async (_req, res) => {
  res.json(await userService.profileOptions());
}));

// Body: { profileId?: string | null, isAdm?: boolean }
router.put('/:id/access', authorize('employees', 'edit'), asyncHandler(async (req, res) => {
  const out = await userService.updateAccess(req.auth!, req.params.id, req.body ?? {});
  console.log(`[users][access] by=${req.auth!.userId} target=${req.params.id} profile=${out.profile?.id ?? 'null'} isAdm=${out.isAdm}`);
  res.json(out);
}));

router.delete('/:id', authorize('employees', 'delete'), asyncHandler(async (req, res) => {
  await userService.delete(req.auth!, req.params.id);
  console.log(`[users][delete] by=${req.auth!.userId} target=${req.params.id}`);
  res.status(204).end();
}));

export default router;
