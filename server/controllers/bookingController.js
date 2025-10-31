import transporter from "../configs/nodemailer.js";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import stripe from "stripe";

// Function to Check Availablity of Room
const checkAvailability = async ({ checkInDate, checkOutDate, room }) => {

  try {
    const bookings = await Booking.find({
      room,
      checkInDate: { $lte: checkOutDate },
      checkOutDate: { $gte: checkInDate },
    });

    const isAvailable = bookings.length === 0;
    return isAvailable;

  } catch (error) {
    console.error(error.message);
  }
};

// API to check availability of room
// POST /api/bookings/check-availability
export const checkAvailabilityAPI = async (req, res) => {
  try {
    const { room, checkInDate, checkOutDate } = req.body;
    const isAvailable = await checkAvailability({ checkInDate, checkOutDate, room });
    res.json({ success: true, isAvailable });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to create a new booking
// POST /api/bookings/book
export const createBooking = async (req, res) => {
  try {
    const { room, checkInDate, checkOutDate, guests } = req.body;

    // Validate required fields
    if (!room || !checkInDate || !checkOutDate || !guests) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields: room, checkInDate, checkOutDate, guests" 
      });
    }

    const user = req.user._id;

    // Check for duplicate booking by same user for same room and dates
    const existingBooking = await Booking.findOne({
      user,
      room,
      checkInDate,
      checkOutDate,
      status: { $ne: 'cancelled' } // Allow booking if previous was cancelled
    });

    if (existingBooking) {
      return res.status(400).json({ 
        success: false, 
        message: "You already have a booking for this room and dates. Please choose different dates or cancel your existing booking first." 
      });
    }

    // Before Booking Check Availability
    const isAvailable = await checkAvailability({
      checkInDate,
      checkOutDate,
      room,
    });

    if (!isAvailable) {
      return res.status(400).json({ success: false, message: "Room is not available for selected dates" });
    }

    // Get totalPrice from Room
    const roomData = await Room.findById(room).populate("hotel");
    if (!roomData) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    let totalPrice = roomData.pricePerNight;

    // Calculate totalPrice based on nights
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const timeDiff = checkOut.getTime() - checkIn.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));

    if (nights <= 0) {
      return res.status(400).json({ success: false, message: "Invalid date range" });
    }

    totalPrice *= nights;

    const booking = await Booking.create({
      user,
      room,
      hotel: roomData.hotel._id,
      guests: +guests,
      checkInDate,
      checkOutDate,
      totalPrice,
      status: "confirmed"
    });

    // Send email only if SMTP is configured
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const mailOptions = {
          from: process.env.SENDER_EMAIL || process.env.SMTP_USER,
          to: req.user.email,
          subject: 'Hotel Booking Details',
          html: `
            <h2>Your Booking Details</h2>
            <p>Dear ${req.user.username},</p>
            <p>Thank you for your booking! Here are your details:</p>
            <ul>
              <li><strong>Booking ID:</strong> ${booking._id}</li>
              <li><strong>Hotel Name:</strong> ${roomData.hotel.name}</li>
              <li><strong>Location:</strong> ${roomData.hotel.address}</li>
              <li><strong>Check-in:</strong> ${new Date(booking.checkInDate).toDateString()}</li>
              <li><strong>Check-out:</strong> ${new Date(booking.checkOutDate).toDateString()}</li>
              <li><strong>Total Amount:</strong> ${process.env.CURRENCY || '$'}${booking.totalPrice}</li>
            </ul>
            <p>We look forward to welcoming you!</p>
          `,
        };

        await transporter.sendMail(mailOptions);
        console.log("✅ Booking confirmation email sent");
      } catch (emailError) {
        console.error("❌ Email sending failed:", emailError.message);
        // Don't fail the booking if email fails
      }
    }

    res.json({ 
      success: true, 
      message: "Booking created successfully",
      booking: {
        id: booking._id,
        totalPrice: booking.totalPrice,
        status: booking.status
      }
    });

  } catch (error) {
    console.error("❌ Create booking error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to create booking: " + error.message 
    });
  }
};

// API to get all bookings for a user
// GET /api/bookings/user
export const getUserBookings = async (req, res) => {
  try {
    const user = req.user._id;
    const bookings = await Booking.find({ user })
      .populate({
        path: "room",
        select: "name roomType pricePerNight amenities images isAvailable"
      })
      .populate({
        path: "hotel",
        select: "name address city"
      })
      .sort({ createdAt: -1 });
    
    // Filter out bookings with null room data (deleted rooms)
    const validBookings = bookings.filter(booking => booking.room !== null && booking.hotel !== null);
    
    console.log("🔍 User bookings found:", bookings.length);
    console.log("🔍 Valid user bookings (with room data):", validBookings.length);
    
    res.json({ success: true, bookings: validBookings });
  } catch (error) {
    console.error("❌ Get user bookings error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch bookings" });
  }
};


export const getHotelBookings = async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ owner: req.auth.userId });
    if (!hotel) {
      return res.status(404).json({ success: false, message: "No Hotel found" });
    }
    
    const bookings = await Booking.find({ hotel: hotel._id })
      .populate({
        path: "room",
        select: "name roomType pricePerNight amenities images isAvailable"
      })
      .populate({
        path: "hotel",
        select: "name address city"
      })
      .populate({
        path: "user",
        select: "username email"
      })
      .sort({ createdAt: -1 });
    
    // Filter out bookings with null room data (deleted rooms)
    const validBookings = bookings.filter(booking => booking.room !== null);
    
    console.log("🔍 All bookings found:", bookings.length);
    console.log("🔍 Valid bookings (with room data):", validBookings.length);
    
    // Total Bookings (all bookings except cancelled)
    const totalBookings = validBookings.filter(booking => booking.status !== 'cancelled').length;
    
    // Total Revenue (from all non-cancelled bookings)
    const activeBookings = validBookings.filter(booking => booking.status !== 'cancelled');
    const totalRevenue = activeBookings.reduce((acc, booking) => acc + (booking.totalPrice || 0), 0);
    
    // Paid Revenue (from paid bookings)
    const paidBookings = validBookings.filter(booking => booking.isPaid === true);
    const paidRevenue = paidBookings.reduce((acc, booking) => acc + (booking.totalPrice || 0), 0);

    console.log("📊 Dashboard Data:", {
      totalBookings: totalBookings,
      totalRevenue: totalRevenue,
      paidRevenue: paidRevenue,
      pendingRevenue: totalRevenue - paidRevenue,
      bookingsCount: bookings.length,
      validBookingsCount: validBookings.length,
      activeBookingsCount: activeBookings.length,
      paidBookingsCount: paidBookings.length
    });

    res.json({ 
      success: true, 
      dashboardData: { 
        totalBookings, 
        totalRevenue, 
        paidRevenue,
        pendingRevenue: totalRevenue - paidRevenue,
        bookings: validBookings // Only return bookings with valid room data
      } 
    });
  } catch (error) {
    console.error("❌ Get hotel bookings error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch bookings" });
  }
};


export const stripePayment = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ success: false, message: "Booking ID is required" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const roomData = await Room.findById(booking.room).populate("hotel");
    if (!roomData) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    const totalPrice = booking.totalPrice;
    const { origin } = req.headers;

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(500).json({ success: false, message: "Payment service not configured" });
    }

    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

    // Create Line Items for Stripe
    const line_items = [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `${roomData.hotel.name} - ${roomData.roomType}`,
            description: `Check-in: ${new Date(booking.checkInDate).toDateString()}, Check-out: ${new Date(booking.checkOutDate).toDateString()}`,
          },
          unit_amount: Math.round(totalPrice * 100), // Ensure integer
        },
        quantity: 1,
      },
    ];

    // Create Checkout Session
    const session = await stripeInstance.checkout.sessions.create({
      line_items,
      mode: "payment",
      success_url: `${origin}/my-bookings?payment=success&bookingId=${bookingId}`,
      cancel_url: `${origin}/my-bookings?payment=cancelled&bookingId=${bookingId}`,
      metadata: {
        bookingId: bookingId.toString(),
      },
      customer_email: req.user.email,
    });

    console.log("✅ Stripe session created:", session.id);
    console.log("📋 Session metadata:", session.metadata);
    res.json({ success: true, url: session.url });

  } catch (error) {
    console.error("❌ Stripe payment error:", error);
    res.status(500).json({ success: false, message: "Payment processing failed: " + error.message });
  }
}

// Manual payment confirmation endpoint (for testing/backup)
export const confirmPayment = async (req, res) => {
  try {
    const { bookingId, action } = req.body;

    // Handle cancellation via confirm-payment endpoint as workaround
    if (action === 'cancel') {
      console.log("🔄 Cancelling booking via confirm-payment endpoint:", bookingId);
      
      const userId = req.user._id;
      const booking = await Booking.findById(bookingId)
        .populate('room')
        .populate('user', 'username email');

      if (!booking) {
        return res.status(404).json({ success: false, message: "Booking not found" });
      }

      if (booking.user._id.toString() !== userId.toString()) {
        return res.status(403).json({ success: false, message: "Access denied" });
      }

      if (booking.status === 'cancelled') {
        return res.status(400).json({ success: false, message: "Booking is already cancelled" });
      }

      const updatedBooking = await Booking.findByIdAndUpdate(
        bookingId,
        { status: 'cancelled', cancelledAt: new Date() },
        { new: true }
      );

      console.log("✅ Booking cancelled via workaround:", bookingId);
      return res.json({ success: true, message: "Booking cancelled successfully", booking: updatedBooking });
    }

    if (!bookingId) {
      return res.status(400).json({ success: false, message: "Booking ID is required" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        isPaid: true,
        paymentMethod: "Manual",
        status: "confirmed"
      },
      { new: true }
    );

    console.log("✅ Manual payment confirmation for booking:", bookingId);
    res.json({ 
      success: true, 
      message: "Payment confirmed manually",
      booking: updatedBooking
    });

  } catch (error) {
    console.error("❌ Manual payment confirmation error:", error);
    res.status(500).json({ success: false, message: "Failed to confirm payment" });
  }
}

// API to cancel a booking
// PUT /api/bookings/cancel/:bookingId
export const cancelBooking = async (req, res) => {
  try {
    console.log("🚀 Cancel booking endpoint hit!");
    console.log("📝 Request params:", req.params);
    console.log("👤 User:", req.user?._id);
    
    const { bookingId } = req.params;
    const userId = req.user._id;

    if (!bookingId) {
      return res.status(400).json({ success: false, message: "Booking ID is required" });
    }

    // Find the booking and verify ownership
    const booking = await Booking.findById(bookingId)
      .populate('room')
      .populate('user', 'username email');

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    // Check if user owns this booking
    if (booking.user._id.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: "Access denied. You can only cancel your own bookings." });
    }

    // Check if booking can be cancelled (not already cancelled or completed)
    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: "Booking is already cancelled" });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ success: false, message: "Cannot cancel a completed booking" });
    }

    // Check if booking is too close to check-in date (optional business rule)
    const checkInDate = new Date(booking.checkInDate);
    const today = new Date();
    const daysUntilCheckIn = Math.ceil((checkInDate - today) / (1000 * 60 * 60 * 24));

    // Cancel the booking
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      { 
        status: 'cancelled',
        cancelledAt: new Date()
      },
      { new: true }
    );

    console.log("✅ Booking cancelled:", bookingId, "by user:", userId);

    // Send cancellation email to user
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: booking.user.email,
        subject: "Booking Cancellation Confirmation - StayLink",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4f46e5;">Booking Cancelled</h2>
            <p>Dear ${booking.user.username},</p>
            <p>Your booking has been successfully cancelled.</p>
            
            <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Booking Details:</h3>
              <p><strong>Booking ID:</strong> ${booking._id}</p>
              <p><strong>Hotel:</strong> ${booking.room.hotel}</p>
              <p><strong>Room:</strong> ${booking.room.name}</p>
              <p><strong>Check-in:</strong> ${new Date(booking.checkInDate).toLocaleDateString()}</p>
              <p><strong>Check-out:</strong> ${new Date(booking.checkOutDate).toLocaleDateString()}</p>
              <p><strong>Guests:</strong> ${booking.guests}</p>
              <p><strong>Total Amount:</strong> $${booking.totalAmount}</p>
              <p><strong>Cancelled on:</strong> ${new Date().toLocaleDateString()}</p>
            </div>

            <p>If you have any questions or need assistance, please contact our support team.</p>
            <p>Thank you for choosing StayLink!</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log("✅ Cancellation email sent to:", booking.user.email);
    } catch (emailError) {
      console.error("❌ Failed to send cancellation email:", emailError);
      // Don't fail the cancellation if email fails
    }

    res.json({ 
      success: true, 
      message: "Booking cancelled successfully",
      booking: updatedBooking
    });

  } catch (error) {
    console.error("❌ Cancel booking error:", error);
    res.status(500).json({ success: false, message: "Failed to cancel booking" });
  }
}