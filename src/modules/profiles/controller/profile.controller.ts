import { Router } from 'express';
import { authenticate, profileService } from '../../../container';
import { authorize } from '../../../shared/middleware/auth';
import { asyncHandler } from '../../../shared/middleware/errorHandler';

const router = Router();
router.use(authenticate);

router.get('/', authorize('profiles', 'view'), asyncHandler(async (_req, res) => {
  res.json(await profileService.list());
}));

router.get('/:id', authorize('profiles', 'view'), asyncHandler(async (req, res) => {
  res.json(await profileService.get(req.params.id));
}));

router.post('/', authorize('profiles', 'create'), asyncHandler(async (req, res) => {
  const out = await profileService.create(req.body);
  console.log(`[profiles][create] by=${req.auth!.userId} id=${out.id} name=${out.name}`);
  res.status(201).json(out);
}));

router.put('/:id', authorize('profiles', 'edit'), asyncHandler(async (req, res) => {
  const out = await profileService.update(req.params.id, req.body);
  console.log(`[profiles][update] by=${req.auth!.userId} id=${out.id}`);
  res.json(out);
}));

router.delete('/:id', authorize('profiles', 'delete'), asyncHandler(async (req, res) => {
  await profileService.delete(req.params.id);
  console.log(`[profiles][delete] by=${req.auth!.userId} id=${req.params.id}`);
  res.status(204).end();
}));

export default router;
