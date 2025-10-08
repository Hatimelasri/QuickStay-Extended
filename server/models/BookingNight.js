import mongoose from "mongoose";
const { Schema } = mongoose;


const bookingNightSchema = new Schema({
  room:   { type: String, ref: "Room", required: true },   // String wie in Booking.js
  date:   { type: Date, required: true },                  // UTC-Midnight speichern
  booking:{ type: String, ref: "Booking", required: true },// String-ID okay für Demo
  user:   { type: String, ref: "User" },
  status: { type: String, enum: ["pending","confirmed","cancelled"], default: "confirmed" }
}, { timestamps: true });

// Technische Einzigartigkeit pro (room, date)
bookingNightSchema.index({ room: 1, date: 1 }, { unique: true, name: "uniq_room_date" });

export default mongoose.model("BookingNight", bookingNightSchema);
