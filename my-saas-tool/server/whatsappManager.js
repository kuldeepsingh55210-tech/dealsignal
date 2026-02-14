const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const fs = require('fs');
const path = require('path');
const pino = require('pino');
const Lead = require('./models/Lead');
const LidMapping = require('./models/LidMapping');

// CUSTOM STORE IMPLEMENTATION
function makeInMemoryStore({ logger }) {
    const contacts = {};
    return {
        contacts,
        bind: (ev) => {
            ev.on('contacts.upsert', (newContacts) => {
                for (const contact of newContacts) {
                    if (contacts[contact.id]) {
                        Object.assign(contacts[contact.id], contact);
                    } else {
                        contacts[contact.id] = contact;
                    }
                }
            });
            ev.on('contacts.update', (updates) => {
                for (const update of updates) {
                    if (contacts[update.id]) {
                        Object.assign(contacts[update.id], update);
                    }
                }
            });
        }
    };
}

// --- SESSION MANAGEMENT ---
const sessions = new Map();
const sessionDir = path.join(__dirname, 'auth_info_baileys');
let io; // Global IO instance

if (!fs.existsSync(sessionDir)) {
    fs.mkdirSync(sessionDir, { recursive: true });
}

const store = makeInMemoryStore({ logger: pino({ level: 'silent' }) });
const lidMap = new Map();

const loadMappings = async (userId) => {
    try {
        const mappings = await LidMapping.find({ userId });
        mappings.forEach(m => {
            if (m.realJid && m.lid) {
                lidMap.set(`${userId}:${m.lid}`, m.realJid);
            }
        });
        console.log(`[INIT] Loaded ${mappings.length} LID mappings from DB.`);
    } catch (e) {
        console.error('[INIT ERROR] Failed to load mappings:', e);
    }
};

const connectToWhatsApp = async (socketIo, userId) => {
    if (socketIo) io = socketIo;
    console.log(`[INIT] Starting WhatsApp connection for user ${userId}...`);

    if (sessions.has(userId)) {
        console.log(`[INIT] Closing existing session for user ${userId}`);
        const oldSock = sessions.get(userId);
        try { oldSock.end(undefined); } catch (e) { }
        sessions.delete(userId);
    }

    await loadMappings(userId);

    const { state, saveCreds } = await useMultiFileAuthState(path.join(sessionDir, userId));

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: pino({ level: 'silent' }), // Keep internal logs silent to avoid noise, we use our own logs
        browser: ["DealSignal SaaS", "Chrome", "1.0.0"],
        syncFullHistory: false,
        generateHighQualityLinkPreview: true,
    });

    store.bind(sock.ev);
    sessions.set(userId, sock);

    // CONNECTION UPDATE HANDLER
    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        console.log(`[CONNECTION UPDATE] User ${userId}: ${connection || 'connecting...'}`);

        if (qr) {
            console.log(`[QR] Generated for user ${userId}`);
            if (io) io.to(`user-${userId}`).emit('qr', qr);
        }

        if (connection === 'open') {
            console.log(`[CONNECTED] WhatsApp connected for user ${userId}`);
            if (io) io.to(`user-${userId}`).emit('status', 'connected');
        }

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            const statusCode = (lastDisconnect.error)?.output?.statusCode;

            console.log(`[DISCONNECT] User ${userId} disconnected. Code: ${statusCode}. Reconnect: ${shouldReconnect}`);

            if (statusCode === 401) {
                console.log(`[LOGOUT] Session invalidated/Logged out.`);
                const sessionPath = path.join(sessionDir, userId);
                if (fs.existsSync(sessionPath)) {
                    fs.rmSync(sessionPath, { recursive: true, force: true });
                }
                sessions.delete(userId);
                if (io) io.to(`user-${userId}`).emit('status', 'disconnected');
                return;
            }

            if (shouldReconnect) {
                if (io) io.to(`user-${userId}`).emit('status', 'reconnecting');
                setTimeout(() => connectToWhatsApp(io, userId), 5000);
            } else {
                sessions.delete(userId);
                if (io) io.to(`user-${userId}`).emit('status', 'disconnected');
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    // MESSAGE HANDLER - GLOBAL LISTENER
    sock.ev.on('messages.upsert', async ({ messages, type }) => {

        // 2. BRUTE FORCE LOG (User Request)
        console.log("\n!!! MESSAGE DETECTED !!!");
        console.log(JSON.stringify(messages, null, 2));
        console.log("---------------------------------------------------");

        if (type === 'notify') {
            for (const m of messages) {
                if (!m.key.fromMe) {
                    const remoteJid = m.key.remoteJid;
                    const pushName = m.pushName || 'Unknown Lead';
                    const text = m.message?.conversation || m.message?.extendedTextMessage?.text;

                    if (!text) {
                        console.log(`[SKIP] No text content in message from ${remoteJid}`);
                        continue;
                    }

                    // --- 1. THE DEEP SCAN ---
                    const candidates = [
                        m.key.participant,           // Check A
                        m.key.remoteJid,             // Check B
                        ...(m.messageStubParameters || []) // Check C
                    ];

                    let detectedNumber = '';

                    for (const candidate of candidates) {
                        if (candidate && typeof candidate === 'string') {
                            const digits = candidate.match(/\d+/g)?.join('') || '';
                            if (digits.length >= 10) {
                                detectedNumber = digits;
                                break;
                            }
                        }
                    }

                    if (!detectedNumber && pushName !== 'Unknown Lead') {
                        detectedNumber = pushName;
                    }

                    // Strip '8666' if present
                    if (detectedNumber && detectedNumber.startsWith('8666') && detectedNumber.length > 10) {
                        detectedNumber = detectedNumber.replace(/^8666/, '');
                    }

                    // 4. Terminal Log
                    console.log("--- CRACKED NUMBER: " + detectedNumber);

                    let chatId = remoteJid;

                    // 3. Force Update Atlas
                    let lead;
                    try {
                        lead = await Lead.findOneAndUpdate(
                            { userId, chatId: chatId },
                            {
                                $setOnInsert: {
                                    userId,
                                    name: pushName,
                                    status: 'Cold',
                                    currentQuestionIndex: 0,
                                    answers: {},
                                    createdAt: new Date(),
                                    messages: []
                                },
                                $set: {
                                    phone: detectedNumber, // FORCE PHONE UPDATE
                                    lastActivity: new Date(),
                                    name: (pushName !== 'Unknown Lead') ? pushName : 'Customer'
                                }
                            },
                            { upsert: true, new: true, setDefaultsOnInsert: true }
                        );
                        console.log(`[DB SYNC] Lead synced for ID ${chatId}. Step: ${lead.currentQuestionIndex}`);
                    } catch (err) {
                        console.error(`[DB ERROR] Upsert failed for ${chatId}:`, err);
                        lead = new Lead({ userId, phone: detectedNumber, chatId: chatId, currentQuestionIndex: 0 });
                    }

                    lead.messages.push({
                        sender: 'lead',
                        text: text,
                        timestamp: new Date()
                    });

                    // --- BOT LOGIC ---
                    let replyText = null;
                    let nextIndex = lead.currentQuestionIndex;
                    let updatedAnswers = lead.answers || new Map();
                    if (!(updatedAnswers instanceof Map)) {
                        updatedAnswers = new Map(Object.entries(updatedAnswers));
                    }

                    const lowerText = text.toLowerCase().trim();
                    const input = lowerText;
                    let currentIndex = lead.currentQuestionIndex || 0;

                    if (['hi', 'hello', 'reset', 'restart'].includes(lowerText)) {
                        console.log(`[BOT] Resetting flow for ${detectedNumber}`);
                        updatedAnswers = new Map();
                        lead.currentQuestionIndex = 0;
                        replyText = "Hello! Welcome to DealSignal. Are you looking to Buy or Rent?\n1️⃣ Buy\n2️⃣ Rent\n(Reply 1 or 2)";
                        nextIndex = 1;
                        currentIndex = -1;
                    }

                    try {
                        if (currentIndex === 0) {
                            if (input === '1' || input.includes('buy')) {
                                updatedAnswers.set("Plan", "Buy");
                                replyText = "Aapka approx budget kya hai?\n1️⃣ 20L - 50L\n2️⃣ 50L - 1Cr\n3️⃣ 1Cr se zyada\n\n(Reply with 1, 2, or 3)";
                                nextIndex = 2;
                            } else if (input === '2' || input.includes('rent')) {
                                updatedAnswers.set("Plan", "Rent");
                                replyText = "Aapka approx budget kya hai?\n1️⃣ 20L - 50L\n2️⃣ 50L - 1Cr\n3️⃣ 1Cr se zyada\n\n(Reply with 1, 2, or 3)";
                                nextIndex = 2;
                            } else {
                                replyText = "Welcome to DealSignal! Are you looking to Buy or Rent?\n1️⃣ Buy\n2️⃣ Rent";
                                nextIndex = 1;
                            }
                        } else if (currentIndex === 1) {
                            if (input === '1' || input.includes('buy')) {
                                updatedAnswers.set("Plan", "Buy");
                                replyText = "Aapka approx budget kya hai?\n1️⃣ 20L - 50L\n2️⃣ 50L - 1Cr\n3️⃣ 1Cr se zyada\n\n(Reply with 1, 2, or 3)";
                                nextIndex = 2;
                            } else if (input === '2' || input.includes('rent')) {
                                updatedAnswers.set("Plan", "Rent");
                                replyText = "Aapka approx budget kya hai?\n1️⃣ 20L - 50L\n2️⃣ 50L - 1Cr\n3️⃣ 1Cr se zyada\n\n(Reply with 1, 2, or 3)";
                                nextIndex = 2;
                            } else {
                                replyText = "Please reply with 1 (Buy) or 2 (Rent).";
                                nextIndex = 1;
                            }
                        } else if (currentIndex === 2) {
                            let ans = input;
                            if (input === '1') ans = "20L - 50L";
                            else if (input === '2') ans = "50L - 1Cr";
                            else if (input === '3') ans = "1Cr+";
                            updatedAnswers.set("Budget", ans);
                            replyText = "Aap kis Area/Location mein property dekh rahe hain? (Type Area Name)";
                            nextIndex = 3;
                        } else if (currentIndex === 3) {
                            updatedAnswers.set("Location", text);
                            replyText = "Aapko kis tarah ki property chahiye?\n1️⃣ Bana hua ghar (Ready-to-move)\n2️⃣ Khali Plot (Banwana hai)";
                            nextIndex = 4;
                        } else if (currentIndex === 4) {
                            let ans = input;
                            if (input === '1') ans = "Ready-to-move";
                            else if (input === '2') ans = "Plot/Construction";
                            else ans = text;
                            updatedAnswers.set("Type", ans);
                            replyText = "Aap kab tak plan kar rahe hain?\n1️⃣ Agle 1 mahine mein (Urgent)\n2️⃣ 3 mahine ke andar\n3️⃣ Sirf check kar raha hu";
                            nextIndex = 5;
                        } else if (currentIndex === 5) {
                            let ans = input;
                            if (input === '1') ans = "Immediate (1 Month)";
                            else if (input === '2') ans = "Within 3 Months";
                            else if (input === '3') ans = "Just Browsing";
                            else ans = text;
                            updatedAnswers.set("Timeline", ans);
                            replyText = "Calling ka sahi time?\n1️⃣ Morning (10am-1pm)\n2️⃣ Evening (4pm-8pm)";
                            nextIndex = 6;
                        } else if (currentIndex === 6) {
                            let ans = input;
                            if (input === '1') ans = "Morning (10am-1pm)";
                            else if (input === '2') ans = "Evening (4pm-8pm)";
                            else ans = text;
                            updatedAnswers.set("CallingTime", ans);

                            const plan = (updatedAnswers.get("Plan") || "").toLowerCase();
                            const type = (updatedAnswers.get("Type") || "").toLowerCase();
                            const timeline = (updatedAnswers.get("Timeline") || "").toLowerCase();
                            const budget = (updatedAnswers.get("Budget") || "").toLowerCase();
                            const isUrgent = timeline.includes('immediate') || timeline.includes('1 month');
                            const isMedium = timeline.includes('3 months');
                            const isHighBudget = budget.includes('50l') || budget.includes('1cr');

                            let status = 'Cold';
                            if ((plan.includes('buy') && (isUrgent || isHighBudget)) || (plan.includes('rent') && isUrgent)) {
                                status = 'Hot';
                            } else if (plan.includes('buy') && (isMedium || type.includes('plot'))) {
                                status = 'Warm';
                            }
                            lead.status = status;
                            replyText = `Thank you! Humari team aapse jald hi baat karegi. (Status: ${status})`;
                            nextIndex = 7;
                        }

                        lead.currentQuestionIndex = nextIndex;
                        lead.answers = updatedAnswers;
                    } catch (error) {
                        console.error(`[Bot Logic Error]`, error);
                    }

                    try {
                        const savedLead = await lead.save();
                        console.log(`[STATE SAVED] Updated step to ${savedLead.currentQuestionIndex}`);

                        if (io) {
                            io.to(`user-${userId}`).emit('new_message', { phone: detectedNumber, text });
                            io.to(`user-${userId}`).emit('newLead', savedLead);
                            io.to(`user-${userId}`).emit('leadUpdated', savedLead);
                        }
                    } catch (err) {
                        console.error('[DB SAVE ERROR] Failed to save state before reply:', err);
                    }

                    if (replyText) {
                        try {
                            console.log(`[SEND] Sending to ${chatId}: "${replyText}"`);
                            await sock.sendMessage(chatId, { text: replyText });

                            await Lead.findOneAndUpdate(
                                { _id: lead._id },
                                { $push: { messages: { sender: 'bot', text: replyText, timestamp: new Date() } } }
                            );
                        } catch (e) {
                            console.error(`[SEND ERROR] Failed to send to ${chatId}:`, e);
                        }
                    }
                }
            }
        }
    });

    return sock;
};

// PUBLIC API
const setSocketIO = (socketIoInstance) => {
    io = socketIoInstance;
};

const startWhatsApp = async (userId) => {
    return await connectToWhatsApp(io, userId);
};

const stopWhatsApp = async (userId) => {
    const sock = sessions.get(userId);
    if (sock) {
        sock.end(undefined);
        sessions.delete(userId);
        if (io) io.to(`user-${userId}`).emit('status', 'disconnected');
    }
};

const getSession = (userId) => sessions.get(userId);
const isConnected = (userId) => !!sessions.get(userId)?.ws?.isOpen;

module.exports = {
    connectToWhatsApp,
    setSocketIO,
    startWhatsApp,
    stopWhatsApp,
    getSession,
    isConnected
};
