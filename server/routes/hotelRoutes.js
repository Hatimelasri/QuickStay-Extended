import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { registerHotel, getAllHotels } from "../controllers/hotelController.js";

const hotelRouter = express.Router();

// Bestehende Route (Hotel anlegen, mit Login)
hotelRouter.post("/", protect, registerHotel);

// Neue Route (Alle Hotels abrufen, ohne Login)
hotelRouter.get("/", getAllHotels);

export default hotelRouter;

