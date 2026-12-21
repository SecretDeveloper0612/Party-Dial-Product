import { Hono } from 'hono';
import * as seoController from '../controllers/seoController';

const router = new Hono();

router.get('/bootstrap', seoController.getBootstrap);
router.put('/overrides', seoController.upsertPageOverride);
router.delete('/overrides', seoController.deletePageOverride);
router.post('/cities', seoController.upsertCity);
router.put('/settings', seoController.updateSettings);

export default router;
