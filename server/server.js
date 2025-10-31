import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./configs/db.js";
import { clerkMiddleware } from "@clerk/express";
import userRouter from "./routes/userRoutes.js";
import hotelRouter from "./routes/hotelRoutes.js";
import roomRouter from "./routes/roomRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import clerkWebhooks from "./controllers/clerkWebhooks.js";
import connectCloudinary from "./configs/cloudinary.js";
import { stripeWebhooks } from "./controllers/stripeWebhooks.js";

// Check required environment variables only in production
if (process.env.NODE_ENV === 'production') {
  const requiredEnvVars = [
    'MONGODB_URI',
    'CLERK_WEBHOOK_SECRET',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET'
  ];

  const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
  if (missingEnvVars.length > 0) {
    console.error('Missing required environment variables:', missingEnvVars);
    process.exit(1);
  }
}

// Initialize database and cloudinary connections
let dbConnected = false;
let cloudinaryConnected = false;

const initializeConnections = async () => {
  try {
    if (!dbConnected && process.env.MONGODB_URI) {
      await connectDB();
      dbConnected = true;
    }
    if (!cloudinaryConnected && process.env.CLOUDINARY_CLOUD_NAME) {
      connectCloudinary();
      cloudinaryConnected = true;
    }
  } catch (error) {
    console.error('Connection initialization error:', error);
    // Don't throw error, just log it for development
  }
};

const app = express();
app.use(cors()); // Enable Cross-Origin Resource Sharing

// Initialize connections middleware
app.use(async (req, res, next) => {
  try {
    await initializeConnections();
    next();
  } catch (error) {
    console.error('Connection initialization failed:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Service temporarily unavailable' 
    });
  }
});

// API to listen to Stripe Webhooks
app.post("/api/stripe",express.raw({ type: "application/json" }),stripeWebhooks);

// Middleware to parse JSON
app.use(express.json());

// Only use Clerk middleware if keys are available
if (process.env.CLERK_PUBLISHABLE_KEY) {
  app.use(clerkMiddleware());
} else {
  console.log("⚠️ Clerk middleware disabled - no publishable key found");
}

// API to listen to Clerk Webhooks
app.use("/api/clerk", clerkWebhooks);

app.get("/", (req, res) => res.send("API is working"));
app.use("/api/user", userRouter);
app.use("/api/hotels", hotelRouter);
app.use("/api/rooms", roomRouter);
app.use("/api/bookings", bookingRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(500).json({ 
    success: false, 
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Export the app for Vercel serverless functions
export default app;

// Only start server in development
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
