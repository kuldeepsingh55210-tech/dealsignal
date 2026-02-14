const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const pino = require('pino');

// Config
const PORT = 3001; // Using 3001 to avoid conflict with existing backend

// App Setup
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(express.json());

// Routes
app.get('/', (req, res) => {
    res.send('DealSignal SaaS Backend Running');
});

// Socket.io Connection
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// Start Server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
