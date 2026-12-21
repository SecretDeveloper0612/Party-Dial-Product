import { Hono } from 'hono';
import * as partyBookingController from '../controllers/partyBookingController';

const router = new Hono();

router.post('/create-order', partyBookingController.createPartyOrder);
router.post('/verify-and-issue', partyBookingController.verifyAndIssuePartyTickets);

router.get('/parties', partyBookingController.listParties);
router.post('/parties', partyBookingController.upsertParty);
router.patch('/parties/:id', partyBookingController.updateParty);
router.delete('/parties/:id', partyBookingController.deleteParty);

router.get('/bookings', partyBookingController.listBookings);
router.post('/bookings/:id/cancel', partyBookingController.cancelBooking);
router.post('/bookings/:id/check-in', partyBookingController.toggleCheckIn);

export default router;
