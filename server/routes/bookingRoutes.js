import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { checkAvailabilityAPI, createBooking, getHotelBookings, getUserBookings, stripePayment, confirmPayment, cancelBooking } from '../controllers/bookingController.js';

const bookingRouter = express.Router();

bookingRouter.post('/check-availability', checkAvailabilityAPI);
bookingRouter.post('/book', protect, createBooking);
bookingRouter.get('/user', protect, getUserBookings);
bookingRouter.get('/hotel', protect, getHotelBookings);
bookingRouter.post('/stripe-payment', protect, stripePayment);
bookingRouter.post('/confirm-payment', protect, confirmPayment);
bookingRouter.put('/cancel/:bookingId', protect, cancelBooking);

// Debug route to check if the router is working
bookingRouter.get('/debug', (req, res) => {
  res.json({ success: true, message: 'Booking router is working', routes: [
    'POST /check-availability',
    'POST /book',
    'GET /user', 
    'GET /hotel',
    'POST /stripe-payment',
    'POST /confirm-payment',
    'PUT /cancel/:bookingId'
  ]});
});

export default bookingRouter;