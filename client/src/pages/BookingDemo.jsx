import { useEffect, useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";
// Für CRA: const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000/api";

export default function BookingDemo() {
  const [rooms, setRooms] = useState([]);
  const [room, setRoom] = useState("");
  const [checkInDate, setCheckInDate] = useState("2025-09-10");
  const [checkOutDate, setCheckOutDate] = useState("2025-09-12");
  const [guests, setGuests] = useState(2);
  const [user, setUser] = useState("demo-user");

  const [quote, setQuote] = useState(null);
  const [confirmRes, setConfirmRes] = useState(null);
  const [error, setError] = useState("");

  const [nights, setNights] = useState([]);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/debug/rooms`)
      .then(r => r.json())
      .then(data => {
        setRooms(data || []);
        if (data?.length && !room) setRoom(data[0]._id);
      })
      .catch(e => setError(e.message));
  }, []);

  const body = useMemo(() => ({
    room,
    checkInDate,
    checkOutDate,
    guests: Number(guests),
    user
  }), [room, checkInDate, checkOutDate, guests, user]);

  async function doQuote() {
    setError(""); setQuote(null); setConfirmRes(null);
    try {
      const res = await fetch(`${API_BASE}/bookings/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Quote failed");
      setQuote(data);
    } catch (e) { setError(e.message); }
  }

  async function doConfirm() {
    setError(""); setConfirmRes(null);
    try {
      const res = await fetch(`${API_BASE}/bookings/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || data?.message || "Confirm failed");
      setConfirmRes({ ok: true, ...data });
    } catch (e) {
      setConfirmRes({ ok: false, error: e.message }); // z.B. 409 Conflict
    }
  }

  async function refreshDebug() {
    setError("");
    try {
      const [n1, n2] = await Promise.all([
        fetch(`${API_BASE}/debug/nights?room=${room}`).then(r => r.json()),
        fetch(`${API_BASE}/debug/bookings?room=${room}`).then(r => r.json())
      ]);
      setNights(n1 || []); setBookings(n2 || []);
    } catch (e) { setError(e.message); }
  }

  return (
    <div style={{ maxWidth: 900, margin: "2rem auto", fontFamily: "system-ui, Arial" }}>
      <h1>Booking Demo (Quote & Confirm)</h1>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
        <label>Room
          <select value={room} onChange={e => setRoom(e.target.value)} style={{ width: "100%", padding: 8 }}>
            {rooms.map(r => (
              <option key={r._id} value={r._id}>
                {r._id} — {r.roomType} — {r.pricePerNight}€
              </option>
            ))}
          </select>
        </label>
        <label>Check-in
          <input type="date" value={checkInDate} onChange={e => setCheckInDate(e.target.value)} style={{ width: "100%", padding: 8 }} />
        </label>
        <label>Check-out
          <input type="date" value={checkOutDate} onChange={e => setCheckOutDate(e.target.value)} style={{ width: "100%", padding: 8 }} />
        </label>
        <label>Guests
          <input type="number" min="1" value={guests} onChange={e => setGuests(e.target.value)} style={{ width: "100%", padding: 8 }} />
        </label>
        <label>User
          <input type="text" value={user} onChange={e => setUser(e.target.value)} style={{ width: "100%", padding: 8 }} />
        </label>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
        <button onClick={doQuote}>Quote</button>
        <button onClick={doConfirm}>Confirm</button>
        <button onClick={refreshDebug}>Debug laden</button>
      </div>

      {error && <div style={{ marginTop: 12, color: "#b00020" }}><strong>Fehler:</strong> {error}</div>}

      {quote && (
        <div style={{ marginTop: 12, padding: 12, border: "1px solid #ddd" }}>
          <h3>Quote</h3>
          <pre>{JSON.stringify(quote, null, 2)}</pre>
        </div>
      )}

      {confirmRes && (
        <div style={{ marginTop: 12, padding: 12, border: "1px solid #ddd" }}>
          <h3>Confirm</h3>
          {confirmRes.ok
            ? <pre>{JSON.stringify(confirmRes, null, 2)}</pre>
            : <div><div><strong>Status:</strong> fehlgeschlagen</div><div><strong>Reason:</strong> {confirmRes.error}</div></div>}
        </div>
      )}

      <div style={{ marginTop: 16, padding: 12, border: "1px solid #ddd" }}>
        <h3>Debug: Nights</h3>
        <pre style={{ maxHeight: 200, overflow: "auto" }}>{JSON.stringify(nights, null, 2)}</pre>
        <h3>Debug: Bookings</h3>
        <pre style={{ maxHeight: 200, overflow: "auto" }}>{JSON.stringify(bookings, null, 2)}</pre>
      </div>
    </div>
  );
}
