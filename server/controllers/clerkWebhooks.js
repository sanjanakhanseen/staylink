import { Webhook } from "svix";
import User from "../models/User.js";

// API Controller Function to Manage Clerk User with database
// POST /api/clerk
const clerkWebhooks = async (req, res) => {
  try {
    // Create a Svix instance with clerk webhook secret.
    const whook = new Webhook(process.env.CLERK_WEBHOOK_SECRET);

    // Getting Headers
    const headers = {
      "svix-id": req.headers["svix-id"],
      "svix-timestamp": req.headers["svix-timestamp"],
      "svix-signature": req.headers["svix-signature"],
    };

    // Verifying Headers
    await whook.verify(JSON.stringify(req.body), headers);

    // Getting Data from request body
    const { data, type } = req.body;

    if (!data || !type) {
      return res.status(400).json({ success: false, message: "Invalid webhook data" });
    }

    const userData = {
      _id: data.id,
      email: data.email_addresses[0]?.email_address,
      username: `${data.first_name || ''} ${data.last_name || ''}`.trim() || "User",
      image: data.image_url || "https://via.placeholder.com/150",
      role: "user",
      recentSearchedCities: []
    };

    // Switch Cases for different Events
    switch (type) {
      case "user.created": {
        await User.create(userData);
        console.log("✅ User created:", userData._id);
        break;
      }

      case "user.updated": {
        await User.findByIdAndUpdate(data.id, userData);
        console.log("✅ User updated:", userData._id);
        break;
      }

      case "user.deleted": {
        await User.findByIdAndDelete(data.id);
        console.log("✅ User deleted:", data.id);
        break;
      }

      default:
        console.log("ℹ️ Unhandled webhook type:", type);
        break;
    }

    res.json({ success: true, message: "Webhook Received" });
  } catch (error) {
    console.error("❌ Clerk webhook error:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

export default clerkWebhooks;