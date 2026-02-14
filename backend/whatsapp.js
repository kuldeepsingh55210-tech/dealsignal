const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
} = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
const fs = require('fs');

// --- Server Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for now (dev mode)
        methods: ["GET", "POST"]
    }
});

const PORT = 3000;

// --- WhatsApp Logic ---

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    const { version, isLatest } = await fetchLatestBaileysVersion();

    console.log(`Using WA v${version.join('.')}, isLatest: ${isLatest}`);

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }), // Hide noisy logs
        printQRInTerminal: true, // Print QR to terminal
        auth: state,
        browser: ['DealSignal Admin', 'Chrome', '1.0.0'],
        markOnlineOnConnect: true,
    });

    // Connection Update Handler
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('QR Code received');
            qrcode.generate(qr, { small: true }); // Print QR to terminal
            // Emit QR to frontend via Socket.io
            io.emit('qr', qr);
        }

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed due to ', lastDisconnect?.error, ', reconnecting ', shouldReconnect);

            // Reconnect if not logged out
            if (shouldReconnect) {
                connectToWhatsApp();
            }
        } else if (connection === 'open') {
            console.log('WhatsApp Connected Successfully');
            io.emit('connection_status', 'connected');
        }
    });

    // Credential Update Handler
    sock.ev.on('creds.update', saveCreds);

    // Message Listener
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type === 'notify') {
            for (const m of messages) {
                if (!m.key.fromMe) {
                    const sender = m.key.remoteJid;
                    const text = m.message?.conversation ||
                        m.message?.extendedTextMessage?.text ||
                        m.message?.imageMessage?.caption ||
                        '[Media/Other]';

                    console.log('------------------------------------------------');
                    console.log(`New Message from: ${sender}`);
                    console.log(`Content: ${text}`);
                    console.log('------------------------------------------------');

                    // Here we can eventually trigger lead qualification logic
                    // io.emit('new_message', { sender, text });
                }
            }
        }
    });
}

// --- Start Server ---

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    // Start WhatsApp connection *after* server starts
    connectToWhatsApp();
});
