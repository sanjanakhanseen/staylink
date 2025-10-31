import stripe from "stripe";
import Booking from "../models/Booking.js";

// API to handle Stripe Webhooks
// POST /api/stripe
export const stripeWebhooks = async (request, response) => {
  try {
    console.log("🔔 Webhook received - Headers:", request.headers);
    console.log("🔔 Webhook received - Body length:", request.body?.length);

    // Stripe Gateway Initialize
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

    const sig = request.headers["stripe-signature"];

    if (!sig) {
      console.error("❌ No stripe-signature header found");
      return response.status(400).send("No stripe-signature header");
    }

    let event;

    try {
      event = stripeInstance.webhooks.constructEvent(request.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error("❌ Webhook signature verification failed:", err.message);
      return response.status(400).send(`Webhook Error: ${err.message}`);
    }

    console.log("✅ Stripe webhook received:", event.type);
    console.log("📋 Event data:", JSON.stringify(event.data.object, null, 2));

    // Handle multiple event types
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const { bookingId } = session.metadata;

      console.log("💰 Checkout session completed:", session.id);
      console.log("📋 Session metadata:", session.metadata);

      if (bookingId) {
        await updateBookingPayment(bookingId, "Stripe");
      } else {
        console.error("❌ No bookingId in session metadata");
      }
    } else if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      console.log("✅ Payment intent succeeded:", paymentIntent.id);
      
      // Try to get session from payment intent
      try {
        const sessions = await stripeInstance.checkout.sessions.list({
          payment_intent: paymentIntent.id,
        });
        
        if (sessions.data.length > 0) {
          const session = sessions.data[0];
          const { bookingId } = session.metadata;
          if (bookingId) {
            await updateBookingPayment(bookingId, "Stripe");
          }
        }
      } catch (sessionError) {
        console.error("❌ Error getting session from payment intent:", sessionError);
      }
    } else {
      console.log("ℹ️ Unhandled event type:", event.type);
    }

    response.json({ received: true });
  } catch (error) {
    console.error("❌ Stripe webhook error:", error);
    response.status(500).json({ error: "Webhook processing failed" });
  }
};

// Helper function to update booking payment
const updateBookingPayment = async (bookingId, paymentMethod) => {
  try {
    // Find the booking first to see its current state
    const existingBooking = await Booking.findById(bookingId);
    console.log("🔍 Existing booking:", existingBooking ? {
      id: existingBooking._id,
      status: existingBooking.status,
      isPaid: existingBooking.isPaid,
      totalPrice: existingBooking.totalPrice
    } : "Not found");

    if (!existingBooking) {
      console.error("❌ Booking not found:", bookingId);
      return;
    }

    // Mark Payment as Paid
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId, 
      { 
        isPaid: true, 
        paymentMethod: paymentMethod,
        status: "confirmed"
      },
      { new: true }
    );

    if (updatedBooking) {
      console.log("✅ Payment confirmed for booking:", bookingId);
      console.log("📊 Updated booking:", {
        id: updatedBooking._id,
        status: updatedBooking.status,
        isPaid: updatedBooking.isPaid,
        totalPrice: updatedBooking.totalPrice
      });
    } else {
      console.error("❌ Failed to update booking:", bookingId);
    }
  } catch (error) {
    console.error("❌ Error updating booking payment:", error);
  }
};