import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { registerHotel, getAllHotels, getHotelById, updateHotel, deleteHotel } from "../controllers/hotelController.js";

const hotelRouter = express.Router();

// Hotel CRUD routes
hotelRouter.post("/", protect, registerHotel);
hotelRouter.get("/", getAllHotels);
hotelRouter.get("/:id", getHotelById);
hotelRouter.put("/:id", protect, updateHotel);
hotelRouter.delete("/:id", protect, deleteHotel);

export default hotelRouter;
