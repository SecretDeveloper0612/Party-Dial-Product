const express = require('express');
const router = express.Router();
const venueController = require('../controllers/venueController');

// Define routes for venues
router.get('/', venueController.getAllVenues);
router.get('/paid-intake', venueController.listPaidVenuesIntake);
router.post('/', venueController.createVenue);
router.post('/leads', venueController.submitLead);
router.get('/:venueId/leads', venueController.getVenueLeads);
router.get('/:id/intake', venueController.getVenueIntakeById);
router.put('/:id/intake', venueController.saveVenueIntake);
router.get('/:id/blocked-dates', venueController.getVenueBlockedDates);
router.put('/:id/blocked-dates', venueController.updateVenueBlockedDates);
router.patch('/:id/approve', venueController.approveVenue);
router.patch('/:id/reject', venueController.rejectVenue);
router.post('/:id/grant-partner-access', venueController.grantPartnerAccess);
router.put('/:id', venueController.updateVenue);
router.delete('/:id', venueController.deleteVenue);
router.get('/:id', venueController.getVenueById);

// Define routes for reviews
router.get('/:venueId/reviews', venueController.getVenueReviews);
router.post('/reviews', venueController.submitReview);
router.patch('/reviews/:reviewId/reply', venueController.replyToReview);
router.delete('/reviews/:reviewId', venueController.deleteReview);

// Image Proxy (To bypass CORS/Permissions)
router.get('/proxy/image/:bucketId/:fileId', venueController.proxyImage);
router.post('/notify-documents', venueController.notifyDocSubmission);
router.post('/notify-onboarding', venueController.notifyOnboardingComplete);

module.exports = router;
