import { Hono } from 'hono';
import * as quotationController from '../controllers/quotationController';

const router = new Hono();

router.get('/', (c) => c.json({ status: 'success', message: 'Quotations route active' }));
router.post('/send-email', quotationController.sendQuotation);
router.post('/send-client-email', quotationController.sendClientQuotation);

export default router;
