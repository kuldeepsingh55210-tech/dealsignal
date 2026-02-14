# DealSignal SaaS - WhatsApp Automation Tool

A powerful MERN stack application for automating WhatsApp lead qualification and management using the `@whiskeysockets/baileys` library.

## Project Structure

- **server/**: Node.js/Express backend handles WhatsApp socket connection, MongoDB storage, and API routes.
- **client/**: React/Vite frontend for the dashboard, QR scanning, and lead management.

## Prerequisites

- Node.js (v18+)
- MongoDB Atlas Account (or local MongoDB)
- WhatsApp Account (on your phone for scanning)

## Installation

### 1. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file in `server/`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

### 2. Frontend Setup
```bash
cd client
npm install
```
Create a `.env` file in `client/` (optional for local dev, mandatory for prod):
```env
VITE_API_URL=http://localhost:5000
```

## Running Locally

1. **Start Backend:**
   ```bash
   cd server
   npm run dev
   ```
2. **Start Frontend:**
   ```bash
   cd client
   npm run dev
   ```
3. Open `http://localhost:5173` (or port shown).
4. Login/Register.
5. Scan the QR Code with your WhatsApp (Linked Devices).

## Cloud Deployment (Render/Vercel)

### Backend (Render Web Service)
1. **Build Command:** `npm install`
2. **Start Command:** `node index.js`
3. **Environment Variables:**
   - `MONGO_URI`: Your production MongoDB Atlas Connection String
   - `PORT`: 10000 (or default)
   - `NODE_ENV`: production

### Frontend (Render Static Site / Vercel)
1. **Build Command:** `npm run build`
2. **Publish Directory:** `dist`
3. **Environment Variables:**
   - `VITE_API_URL`: The URL of your deployed Backend (e.g., `https://dealsignal-api.onrender.com`)

## Troubleshooting
- **LID Issues:** If numbers appear as `8666...`, the system uses a custom extraction logic to resolve them.
- **Connection Loops:** The system has auto-recovery. If stuck, use the "Force Disconnect" button on the dashboard.
