import mongoose from "mongoose";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import BookingNight from "../models/BookingNight.js";

/** Datum auf UTC-Mitternacht normalisieren */
function atUtcMidnight(d) {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}

/** Nächte & Preis berechnen, inkl. Validierung */
function calcNightsAndTotal(roomDoc, checkInDate, checkOutDate) {
  const checkIn  = atUtcMidnight(checkInDate);
  const checkOut = atUtcMidnight(checkOutDate);
  const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  if (!isFinite(nights) || nights <= 0) {
    const err = new Error("Date range must be at least 1 night");
    err.status = 400;
    throw err;
  }
  const totalPrice = (roomDoc.pricePerNight || 0) * nights;
  return { checkIn, checkOut, nights, totalPrice };
}

/** POST /api/bookings/quote  */
export const getQuote = async (req, res) => {
  try {
    const { room, checkInDate, checkOutDate } = req.body;
    if (!room || !checkInDate || !checkOutDate) {
      return res.status(400).json({ error: "room, checkInDate, checkOutDate required" });
    }

    const roomDoc = await Room.findById(room);
    if (!roomDoc) return res.status(400).json({ error: "Invalid room id" });

    const { checkIn, checkOut, nights, totalPrice } =
      calcNightsAndTotal(roomDoc, checkInDate, checkOutDate);

    // Konflikt prüfen: existiert bereits eine belegte Nacht?
    const conflict = await BookingNight.findOne({
      room,
      date: { $gte: checkIn, $lt: checkOut },
    });

    return res.json({ available: !conflict, nights, totalPrice });
  } catch (e) {
    return res.status(e.status || 500).json({ error: "Quote failed", details: e.message });
  }
};

/** POST /api/bookings/confirm  */
export const confirmBooking = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { room, checkInDate, checkOutDate, guests, user } = req.body;
    if (!room || !checkInDate || !checkOutDate) {
      return res.status(400).json({ success: false, error: "room, checkInDate, checkOutDate required" });
    }

    const roomDoc = await Room.findById(room);
    if (!roomDoc) return res.status(400).json({ success: false, error: "Invalid room id" });

    const { checkIn, checkOut, nights, totalPrice } =
      calcNightsAndTotal(roomDoc, checkInDate, checkOutDate);

    const userId   = user || "dev-user-1";
    const guestsNum = Math.max(1, Number(guests || 1));
    const hotelId  = roomDoc.hotel; 

    let bookingId;
    await session.withTransaction(async () => {
      // 1) Booking anlegen
      const [booking] = await Booking.create([{
        user: userId,
        room,
        hotel: hotelId,
        guests: guestsNum,
        checkInDate,
        checkOutDate,
        totalPrice,
        status: "confirmed",
        paymentMethod: "Pay At Hotel",
        isPaid: false,
      }], { session });
      bookingId = booking._id.toString();

      // 2) Pro Nacht ein Dokument schreiben (Unique-Index verhindert Doppelbuchung)
      const ops = [];
      for (let d = new Date(checkIn); d < checkOut; d.setUTCDate(d.getUTCDate() + 1)) {
        ops.push({
          insertOne: {
            document: {
              room,
              date: new Date(d),
              booking: bookingId,
              user: userId,
              status: "confirmed",
            }
          }
        });
      }
      await BookingNight.bulkWrite(ops, { session, ordered: true });
    });

    return res.status(200).json({ success: true, bookingId, nights, totalPrice });
  } catch (e) {
    if (String(e).includes("E11000") || String(e.message).toLowerCase().includes("duplicate")) {
      return res.status(409).json({ success: false, error: "Conflict: already booked" });
    }
    return res.status(500).json({ success: false, error: "Confirm failed", details: e.message });
  } finally {
    session.endSession();
  }
};
