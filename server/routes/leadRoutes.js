const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const autoLeadController = require('../controllers/autoLeadController');
const crmLeadController = require('../controllers/crmLeadController');

// Auto Set-of-3 Lead Distribution & Engagement Routes
router.get('/auto/overview', autoLeadController.getAutoOverview);
router.put('/auto/policy', autoLeadController.savePolicy);
router.put('/auto/venue-control/:venueId', autoLeadController.saveVenueControl);
router.put('/auto/venue-phone/:venueId', autoLeadController.saveVenuePhone);
router.post('/auto/simulate', autoLeadController.simulateSets);
router.post('/auto/dispatch', autoLeadController.dispatchLead);
router.post('/auto/batches/:batchId/release-next', autoLeadController.releaseBatchNextSet);
router.post('/auto/batches/:batchId/close', autoLeadController.closeBatch);
router.post('/auto/process-due', autoLeadController.triggerDueReleases);
router.post('/track-engagement', autoLeadController.trackEngagement);

// Admin Lead Distribution routes
router.post('/distribute', leadController.distributeLeads);
router.post('/distribute-venues', leadController.distributeLeadsToVenues);
router.post('/distribute-manual-venues', leadController.distributeLeadsManualVenues);
router.post('/sync-gsheet', leadController.syncGoogleSheetLeads);
router.get('/distribution-logs', leadController.getDistributionLogs);
router.get('/user/:userId', leadController.getLeadsForUser);
router.post('/public-inquiry', leadController.processPublicInquiry);
router.post('/general-inquiry', leadController.submitGeneralInquiry);
router.post('/dedicated-inquiry', leadController.submitDedicatedInquiry);
router.post('/partner-enquiry', leadController.savePartnerEnquiry);
router.get('/price-leads', leadController.getPriceLeads);
router.get('/venue-leads-check', leadController.getVenueLeadsForAdmin);
router.post('/redistribute-old', leadController.redistributeOldLeads);
router.get('/check-capacity', leadController.checkLocationCapacity);
router.get('/crm', crmLeadController.listCrmLeads);
router.post('/crm', crmLeadController.createCrmLead);
router.patch('/crm/:id', crmLeadController.updateCrmLead);
router.post('/crm/:id/activities', crmLeadController.addCrmLeadActivity);
router.delete('/crm/:id', crmLeadController.deleteCrmLead);
router.patch('/:id/status', leadController.updateLeadStatus);

module.exports = router;
