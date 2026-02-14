require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

// --- Configuration ---
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dealsignal';

// --- App Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    pingTimeout: 60000, // 1. Socket.io Heartbeat Fix
    cors: {
        origin: "*", // Allow all origins for dev
        methods: ["GET", "POST"]
    }
});

// --- Middleware ---
app.use(express.json());
app.use(cors());

// --- Socket.io Setup ---
const WhatsappManager = require('./whatsappManager');
WhatsappManager.setSocketIO(io);

io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    socket.on('join_room', (userId) => {
        socket.join(`user-${userId}`);
        console.log(`Socket ${socket.id} joined room user-${userId}`);

        // Immediate status check
        if (WhatsappManager.isConnected(userId)) {
            socket.emit('connection_status', 'connected');
        }
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// --- Routes ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/whatsapp', require('./routes/whatsapp'));
app.use('/api/leads', require('./routes/leads'));

app.get('/', (req, res) => {
    res.send('DealSignal MERN Server Running');
});
// 2. MongoDB Connection Resilience Fix
mongoose.connect(MONGO_URI, {
    connectTimeoutMS: 30000,
    socketTimeoutMS: 45000,
    serverSelectionTimeoutMS: 30000
})
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// --- Routes ---


// --- Start Server ---
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
