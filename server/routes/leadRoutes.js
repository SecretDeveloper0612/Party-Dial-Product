const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');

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

module.exports = router;
