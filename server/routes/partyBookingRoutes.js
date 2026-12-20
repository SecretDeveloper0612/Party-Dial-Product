const express = require('express');
const router = express.Router();
const partyBookingController = require('../controllers/partyBookingController');

router.post('/create-order', partyBookingController.createPartyOrder);
router.post('/verify-and-issue', partyBookingController.verifyAndIssuePartyTickets);

// Party Management (Client Sync + Admin Portal)
router.get('/parties', partyBookingController.listParties);
router.post('/parties', partyBookingController.upsertParty);
router.patch('/parties/:id', partyBookingController.updateParty);
router.delete('/parties/:id', partyBookingController.deleteParty);

// Party-Wise Bookings Management (Admin Portal + Client Check-in/Cancel)
router.get('/bookings', partyBookingController.listBookings);
router.post('/bookings/:id/cancel', partyBookingController.cancelBooking);
router.post('/bookings/:id/check-in', partyBookingController.toggleCheckIn);

module.exports = router;
