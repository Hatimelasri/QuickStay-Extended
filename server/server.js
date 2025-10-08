import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./configs/db.js";

// Routen & Models
import userRouter from "./routes/userRoutes.js";
import hotelRouter from "./routes/hotelRoutes.js";
import roomRouter from "./routes/roomRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import bookingExtRoutes from "./routes/bookingExtRoutes.js";
import Room from "./models/Room.js";
import Booking from "./models/Booking.js";
import BookingNight from "./models/BookingNight.js";

// DB verbinden
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Healthcheck
app.get("/", (_req, res) => res.send("API is working"));
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ---- Debug: Rooms anzeigen (IDs für Postman kopieren)
app.get("/api/debug/rooms", async (_req, res) => {
  try {
    const rooms = await Room.find(
      {},
      { _id: 1, hotel: 1, roomType: 1, pricePerNight: 1 }
    ).limit(50);
    res.json(rooms);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---- Debug: alle Bookings (optional Filter per Query)
app.get("/api/debug/bookings", async (req, res) => {
  try {
    const { room, hotel, user } = req.query;
    const where = {};
    if (room)  where.room  = room;
    if (hotel) where.hotel = hotel;
    if (user)  where.user  = user;

    const bookings = await Booking.find(where, {
      _id: 1, user: 1, room: 1, hotel: 1, guests: 1,
      checkInDate: 1, checkOutDate: 1, totalPrice: 1,
      status: 1, createdAt: 1
    }).sort({ createdAt: -1 }).limit(100);

    res.json(bookings);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---- Debug: BookingNight-Einträge (zeigt belegte Nächte)
app.get("/api/debug/nights", async (req, res) => {
  try {
    const { room, date } = req.query;
    const where = {};
    if (room) where.room = room;
    if (date) where.date = new Date(date); // z.B. 2025-09-10

    const nights = await BookingNight.find(
      where,
      { _id: 0, room: 1, date: 1, status: 1, booking: 1, user: 1 } // <-- 'booking' statt 'bookingId'
    ).sort({ date: 1 }).limit(200);

    res.json(nights);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API-Routen
app.use("/api/user", userRouter);
app.use("/api/hotels", hotelRouter);
app.use("/api/rooms", roomRouter);
app.use("/api/bookings", bookingRouter); // /book, /user, ...
app.use("/api", bookingExtRoutes);       // /bookings/quote, /bookings/confirm (Eigenleistung)

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
