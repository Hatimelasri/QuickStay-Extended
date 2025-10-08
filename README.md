# QuickStay Extended – Doppelbuchungen verhindern (MERN)

> **Kurzfassung:**
> Erweiterung eines GreatStack-Hotelbuchungssystems um **Zwei-Phasen-Buchung (Quote & Confirm)**,
> **MongoDB-Transaktionen** und ein neues Datenmodell **BookingNight** mit **Unique Index (room, date)**.
> Ziel: **Konsistentes** System ohne Doppelbuchungen – nachweislich getestet mit Postman.

## 🚀 Inhalt
- [Architektur](#-architektur)
- [Funktionen](#-funktionen)
- [Voraussetzungen](#-voraussetzungen)
- [Setup Backend (server)](#-setup-backend-server)
- [Datenbank befüllen (Beispiel)](#-datenbank-bef%C3%BCllen-beispiel)
- [Debug-Endpoints](#-debug-endpoints)
- [API – Quote & Confirm](#-api--quote--confirm)
- [Frontend (client)](#-frontend-client)
- [Tests (Parallelbuchung)](#-tests-parallelbuchung)
- [Design-Entscheidungen](#-design-entscheidungen)
- [Einschränkungen](#-einschr%C3%A4nkungen)
- [Roadmap](#-roadmap)
- [Danksagung / Quelle](#-danksagung--quelle)
- [Lizenz](#-lizenz)

---

## 🏗 Architektur
- **MERN**: MongoDB, Express (Node.js), React (+ Tailwind)
- **Neu**:
- `BookingNight`-Modell: eine Nacht = ein Dokument
- **Unique Index** auf `(room, date)` → verhindert Doppelbuchungen
- **Transaktionen** in `/api/bookings/confirm` (atomar: Booking + Nights)

**Ordner:**

---

## ✨ Funktionen
- Quote/Confirm Flow (2-Phasen-Buchung)
- Eindeutige Sperre pro Nacht/Zimmer via Unique Index
- Debug-Routen für Inspektion
- Postman-Tests (200 OK vs. 409 Conflict)

---

## 📦 Voraussetzungen
- Node.js 18+
- MongoDB Community (lokal) **im Replica Set** (für Transaktionen)
- Postman (optional)

---

## 🔧 Setup Backend (server)
```bash
cd server
npm install

MONGODB_URI=mongodb://localhost:27017/hotel-booking
PORT=5000

# Dummies
CLOUDINARY_CLOUD_NAME=dummy
CLOUDINARY_API_KEY=dummy
CLOUDINARY_API_SECRET=dummy
CLERK_PUBLISHABLE_KEY=dummy
CLERK_SECRET_KEY=dummy
CLERK_WEBHOOK_SECRET=dummy
STRIPE_PUBLISHABLE_KEY=dummy
STRIPE_SECRET_KEY=dummy
STRIPE_WEBHOOK_SECRET=dummy
SENDER_EMAIL=dummy@example.com
SMTP_USER=dummy
SMTP_PASS=dummy

MONGODB_URI=mongodb://localhost:27017/hotel-booking
PORT=5000
## Start Frontend
cd client
npm install
npm run dev

## Autor

**Hatim El Asri**  
Bachelor of Science in Informatik  
📧 [hatim.elasri.it@gmail.com](mailto:hatim.elasri.it@gmail.com)  
🌐 [GitHub-Profil](https://github.com/hatimelasri)
