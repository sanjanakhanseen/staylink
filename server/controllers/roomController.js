import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import { v2 as cloudinary } from "cloudinary";

// API to create a new room for a hotel
// POST /api/rooms
export const createRoom = async (req, res) => {
  try {
    const { name, roomType, pricePerNight, amenities } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "Images are required" });
    }

    const hotel = await Hotel.findOne({ owner: req.auth.userId });

    if (!hotel) return res.status(404).json({ success: false, message: "No Hotel found" });

    // upload images to cloudinary
    const uploadImages = req.files.map(async (file) => {
      return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          { resource_type: 'auto' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result.secure_url);
          }
        ).end(file.buffer);
      });
    });

    // Wait for all uploads to complete
    const images = await Promise.all(uploadImages);

    await Room.create({
      hotel: hotel._id,
      name,
      roomType,
      pricePerNight: +pricePerNight,
      amenities: JSON.parse(amenities),
      images,
    });

    res.json({ success: true, message: "Room created successfully" });
  } catch (error) {
    console.error("Create room error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// API to get all rooms
// GET /api/rooms
export const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ isAvailable: true })
      .populate({
        path: 'hotel',
        populate: {
          path: 'owner', 
          select: 'image',
        },
      }).sort({ createdAt: -1 });
    res.json({ success: true, rooms });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to get all rooms for a specific hotel
// GET /api/rooms/owner
export const getOwnerRooms = async (req, res) => {
  try {
    const hotelData = await Hotel.findOne({ owner: req.auth.userId });
    const rooms = await Room.find({ hotel: hotelData._id.toString() }).populate("hotel");
    res.json({ success: true, rooms });
  } catch (error) {
    console.log(error);
    
    res.json({ success: false, message: error.message });
  }
};

// API to toggle availability of a room
// POST /api/rooms/toggle-availability
export const toggleRoomAvailability = async (req, res) => {
  try {
    const { roomId } = req.body;
    const roomData = await Room.findById(roomId);
    roomData.isAvailable = !roomData.isAvailable;
    await roomData.save();
    res.json({ success: true, message: "Room availability Updated" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to get a specific room by ID
// GET /api/rooms/:id
export const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    const room = await Room.findById(id).populate('hotel');
    
    if (!room) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }
    
    res.json({ success: true, room });
  } catch (error) {
    console.error("Get room by ID error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// API to update a room
// PUT /api/rooms/:id
export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, roomType, pricePerNight, amenities } = req.body;
    
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    // Check if user owns the hotel that owns this room
    const hotel = await Hotel.findById(room.hotel);
    if (hotel.owner !== req.auth.userId) {
      return res.status(403).json({ success: false, message: "Unauthorized to update this room" });
    }

    let images = room.images; // Keep existing images by default

    // If new images are uploaded, process them
    if (req.files && req.files.length > 0) {
      const uploadImages = req.files.map(async (file) => {
        return new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            { resource_type: 'auto' },
            (error, result) => {
              if (error) reject(error);
              else resolve(result.secure_url);
            }
          ).end(file.buffer);
        });
      });
      images = await Promise.all(uploadImages);
    }

    // Update room data
    room.name = name || room.name;
    room.roomType = roomType || room.roomType;
    room.pricePerNight = pricePerNight ? +pricePerNight : room.pricePerNight;
    room.amenities = amenities ? JSON.parse(amenities) : room.amenities;
    room.images = images;

    await room.save();
    res.json({ success: true, message: "Room updated successfully" });
  } catch (error) {
    console.error("Update room error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// API to delete a room
// DELETE /api/rooms/:id
export const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    // Check if user owns the hotel that owns this room
    const hotel = await Hotel.findById(room.hotel);
    if (hotel.owner !== req.auth.userId) {
      return res.status(403).json({ success: false, message: "Unauthorized to delete this room" });
    }

    await Room.findByIdAndDelete(id);
    res.json({ success: true, message: "Room deleted successfully" });
  } catch (error) {
    console.error("Delete room error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};