
// Get User data using Token (JWT)
// GET /api/user/
export const getUserData = async (req, res) => {
  try {
    const role = req.user?.role || "user";
    const recentSearchedCities = req.user?.recentSearchedCities || [];
    console.log("🔍 getUserData - User ID:", req.user?._id, "Role:", role);
    console.log("🔍 Full user object:", JSON.stringify(req.user, null, 2));
    res.json({ success: true, role, recentSearchedCities });
  } catch (error) {
    console.error("Get user data error:", error);
    res.json({ success: false, message: error.message });
  }
};

// Store User Recent Searched Cities
// POST /api/user/recent-searched-cities
export const storeRecentSearchedCities = async (req, res) => {
  try {
    const { recentSearchedCity } = req.body;
    
    if (!recentSearchedCity) {
      return res.status(400).json({ success: false, message: "recentSearchedCity is required" });
    }
    
    const user = req.user;
    
    // Check if user has a save method (Mongoose document) or is a temporary object
    if (typeof user.save === 'function') {
      // User is a Mongoose document, can save to database
      if (!user.recentSearchedCities) {
        user.recentSearchedCities = [];
      }
      
      // Store max 3 recent searched cities
      if (user.recentSearchedCities.length < 3) {
        user.recentSearchedCities.push(recentSearchedCity);
      } else {
        user.recentSearchedCities.shift();
        user.recentSearchedCities.push(recentSearchedCity);
      }
      
      await user.save();
      res.json({ success: true, message: "City added" });
    } else {
      // User is a temporary object, just return success without saving
      console.log("⚠️ Cannot save to database, user is temporary object");
      res.json({ success: true, message: "City added (temporary)" });
    }
  } catch (error) {
    console.error("Store recent cities error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};