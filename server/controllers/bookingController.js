import transporter from "../configs/nodemailer.js";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import stripe from "stripe";

// Function to Check Availablity of Room
const checkAvailability = async ({ checkInDate, checkOutDate, room }) => {

  try {
    const bookings = await Booking.find({
      room,
      checkInDate: { $lte: checkOutDate },
      checkOutDate: { $gte: checkInDate },
    });

    const isAvailable = bookings.length === 0;
    return isAvailable;

  } catch (error) {
    console.error(error.message);
  }
};

// API to check availability of room
// POST /api/bookings/check-availability
export const checkAvailabilityAPI = async (req, res) => {
  try {
    const { room, checkInDate, checkOutDate } = req.body;
    const isAvailable = await checkAvailability({ checkInDate, checkOutDate, room });
    res.json({ success: true, isAvailable });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to create a new booking
// POST /api/bookings/book
// API to create a new booking (LOCAL, ohne Auth-Pflicht)
export const createBooking = async (req, res) => {
  try {
    // user kommt lokal aus dem Body; fällt sonst auf "dev-user"
    const { room, checkInDate, checkOutDate, guests, user } = req.body;
    const userId = user || req.user?._id || "dev-user";

    if (!room || !checkInDate || !checkOutDate || !guests) {
      return res.status(400).json({ success: false, message: "room, checkInDate, checkOutDate, guests erforderlich" });
    }

    // Vorher: Verfügbarkeit prüfen (wie Vorlage)
    const isAvailable = await checkAvailability({ checkInDate, checkOutDate, room });
    if (!isAvailable) {
      return res.json({ success: false, message: "Room is not available" });
    }

    // Room laden (ohne populate) und validieren
    const roomData = await Room.findById(room);
    if (!roomData) {
      return res.status(400).json({ success: false, message: "Invalid room id" });
    }

    // Preis berechnen
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 3600 * 24));
    if (nights <= 0) {
      return res.status(400).json({ success: false, message: "Date range must be at least 1 night" });
    }

    const totalPrice = (roomData.pricePerNight || 0) * nights;

    // !!! WICHTIGER FIX:
    // Bei dir ist roomData.hotel ein STRING (keine ._id)
    const hotelId = roomData.hotel; 

    // Booking speichern (status/payload minimal)
    const booking = await Booking.create({
      user: userId,
      room,
      hotel: hotelId,
      guests: Number(guests),
      checkInDate,
      checkOutDate,
      totalPrice,
      status: "confirmed",
      paymentMethod: "Pay At Hotel",
      isPaid: false
    });

    // E-Mail lokal abschalten (nur wenn SEND_EMAIL=true gesetzt ist, versuchen wir zu senden)
    if (process.env.SEND_EMAIL === "true") {
      try {
        const mailOptions = {
          from: process.env.SENDER_EMAIL,
          to: req.user?.email || "test@example.com",
          subject: "Hotel Booking Details",
          html: `
            <h2>Your Booking Details</h2>
            <ul>
              <li><strong>Booking ID:</strong> ${booking.id}</li>
              <li><strong>Date:</strong> ${booking.checkInDate.toDateString()}</li>
              <li><strong>Total:</strong> ${process.env.CURRENCY || "$"} ${booking.totalPrice}</li>
            </ul>
          `,
        };
        await transporter.sendMail(mailOptions);
      } catch (mailErr) {
        // lokal ignorieren
        console.warn("Email send skipped/failed (local):", mailErr.message);
      }
    }

    return res.json({ success: true, message: "Booking created successfully", booking });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to create booking", details: error.message });
  }
};


// API to get all bookings for a user
// GET /api/bookings/user
export const getUserBookings = async (req, res) => {
  try {
    const user = req.user._id;
    const bookings = await Booking.find({ user }).populate("room hotel").sort({ createdAt: -1 });
    res.json({ success: true, bookings });
  } catch (error) {
    res.json({ success: false, message: "Failed to fetch bookings" });
  }
};


export const getHotelBookings = async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ owner: req.auth.userId });
    if (!hotel) {
      return res.json({ success: false, message: "No Hotel found" });
    }
    const bookings = await Booking.find({ hotel: hotel._id }).populate("room hotel user").sort({ createdAt: -1 });
    // Total Bookings
    const totalBookings = bookings.length;
    // Total Revenue
    const totalRevenue = bookings.reduce((acc, booking) => acc + booking.totalPrice, 0);

    res.json({ success: true, dashboardData: { totalBookings, totalRevenue, bookings } });
  } catch (error) {
    res.json({ success: false, message: "Failed to fetch bookings" });
  }
};


export const stripePayment = async (req, res) => {
  try {

    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId);
    const roomData = await Room.findById(booking.room).populate("hotel");
    const totalPrice = booking.totalPrice;

    const { origin } = req.headers;

    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

    // Create Line Items for Stripe
    const line_items = [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: roomData.hotel.name,
          },
          unit_amount: totalPrice * 100,
        },
        quantity: 1,
      },
    ];

    // Create Checkout Session
    const session = await stripeInstance.checkout.sessions.create({
      line_items,
      mode: "payment",
      success_url: `${origin}/loader/my-bookings`,
      cancel_url: `${origin}/my-bookings`,
      metadata: {
        bookingId,
      },
    });
    res.json({ success: true, url: session.url });

  } catch (error) {
    res.json({ success: false, message: "Payment Failed" });
  }
}