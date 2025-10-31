import Hotel from "../models/Hotel.js";
import User from "../models/User.js";

// API to create a new hotel
// POST /api/hotels
export const registerHotel = async (req, res) => {
  try {

    const { name, address, contact, city } = req.body;
    const owner = req.user._id;

    // Check if User Already Registered
    const hotel = await Hotel.findOne({ owner });
    if (hotel) {
      return res.json({ success: false, message: "Hotel Already Registered" });
    }

    await Hotel.create({ name, address, contact, city, owner });

    // Update User Role
    console.log("🔄 Updating user role to hotelOwner for user:", owner);
    const updatedUser = await User.findByIdAndUpdate(owner, { role: "hotelOwner" }, { new: true });
    console.log("✅ User role updated:", updatedUser ? "Success" : "Failed");
    
    if (!updatedUser) {
      console.log("⚠️ User not found in database for role update:", owner);
    } else {
      console.log("✅ Updated user role:", updatedUser.role);
    }

    res.json({ success: true, message: "Hotel Registered Successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to get all hotels
// GET /api/hotels
export const getAllHotels = async (req, res) => {
  try {
    const hotels = await Hotel.find({}).populate('owner', 'username email image');
    res.json({ success: true, hotels });
  } catch (error) {
    console.error("Get all hotels error:", error);
    res.json({ success: false, message: error.message });
  }
};

// API to get a specific hotel by ID
// GET /api/hotels/:id
export const getHotelById = async (req, res) => {
  try {
    const { id } = req.params;
    const hotel = await Hotel.findById(id).populate('owner', 'username email image');
    
    if (!hotel) {
      return res.json({ success: false, message: "Hotel not found" });
    }
    
    res.json({ success: true, hotel });
  } catch (error) {
    console.error("Get hotel by ID error:", error);
    res.json({ success: false, message: error.message });
  }
};

// API to update hotel details
// PUT /api/hotels/:id
export const updateHotel = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, contact, city } = req.body;
    const userId = req.user._id;

    // Check if hotel exists and belongs to the user
    const hotel = await Hotel.findOne({ _id: id, owner: userId });
    if (!hotel) {
      return res.json({ success: false, message: "Hotel not found or access denied" });
    }

    // Update hotel details
    const updatedHotel = await Hotel.findByIdAndUpdate(
      id,
      { name, address, contact, city },
      { new: true }
    ).populate('owner', 'username email image');

    res.json({ success: true, message: "Hotel updated successfully", hotel: updatedHotel });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to delete a hotel
// DELETE /api/hotels/:id
export const deleteHotel = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Check if hotel exists and belongs to the user
    const hotel = await Hotel.findOne({ _id: id, owner: userId });
    if (!hotel) {
      return res.json({ success: false, message: "Hotel not found or access denied" });
    }

    // Delete the hotel
    await Hotel.findByIdAndDelete(id);

    // Update user role back to regular user if they have no more hotels
    const remainingHotels = await Hotel.findOne({ owner: userId });
    if (!remainingHotels) {
      await User.findByIdAndUpdate(userId, { role: "user" });
    }

    res.json({ success: true, message: "Hotel deleted successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};