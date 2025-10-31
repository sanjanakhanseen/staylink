import User from "../models/User.js";

// Middleware to check if user is authenticated
export const protect = async (req, res, next) => {
  try {
    const { userId } = req.auth;
    if (!userId) {
      return res.status(401).json({ success: false, message: "not authenticated" });
    }
    
    let user = await User.findById(userId);
    if (!user) {
      console.log("🔄 User not found in database, creating user record:", userId);
      // Create user record if it doesn't exist
      try {
        const userData = {
          _id: userId,
          username: "User",
          email: "user@example.com",
          image: "https://via.placeholder.com/150",
          role: "user",
          recentSearchedCities: []
        };
        user = await User.create(userData);
        console.log("✅ User created in database:", userId);
      } catch (createError) {
        console.error("❌ Failed to create user:", createError);
        return res.status(500).json({ success: false, message: "Failed to create user account" });
      }
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(500).json({ success: false, message: "authentication error" });
  }
};