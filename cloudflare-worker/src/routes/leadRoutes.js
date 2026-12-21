import { Hono } from 'hono';
import * as leadController from '../controllers/leadController';
import * as crmLeadController from '../controllers/crmLeadController';

const router = new Hono();

router.post('/distribute', leadController.distributeLeads);
router.post('/distribute-venues', leadController.distributeLeadsToVenues);
router.post('/sync-gsheet', leadController.syncGoogleSheetLeads);
router.get('/distribution-logs', leadController.getDistributionLogs);
router.get('/user/:userId', leadController.getLeadsForUser);
router.post('/public-inquiry', leadController.processPublicInquiry);
router.post('/partner-enquiry', leadController.savePartnerEnquiry);
router.get('/price-leads', leadController.getPriceLeads);
router.get('/venue-leads-check', leadController.getVenueLeadsForAdmin);
router.post('/redistribute-old', leadController.redistributeOldLeads);

// B2B Venue Partner Sales CRM endpoints
router.get('/crm', crmLeadController.listCrmLeads);
router.post('/crm', crmLeadController.createCrmLead);
router.patch('/crm/:id', crmLeadController.updateCrmLead);
router.post('/crm/:id/activities', crmLeadController.addCrmLeadActivity);
router.delete('/crm/:id', crmLeadController.deleteCrmLead);

export default router;
