import express from "express";
import { getQuote, confirmBooking } from "../controllers/bookingExtController.js";

const router = express.Router();

// NICHT protect — lokal testen 
router.post("/bookings/quote", getQuote);
router.post("/bookings/confirm", confirmBooking);

export default router;
