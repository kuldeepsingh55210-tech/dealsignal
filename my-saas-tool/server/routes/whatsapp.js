const express = require('express');
const router = express.Router();
const WhatsappManager = require('../whatsappManager');

const User = require('../models/User');

// Route: POST /api/whatsapp/connect
// Desc: Initialize WhatsApp session for a user
router.post('/connect', async (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        return res.status(400).json({ msg: 'userId is required' });
    }

    try {
        await WhatsappManager.startWhatsApp(userId);
        res.json({ msg: 'Session initialization started' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message, stack: process.env.NODE_ENV === 'development' ? err.stack : undefined });
    }
});

// Route: POST /api/whatsapp/disconnect
// Desc: Force disconnect session
router.post('/disconnect', async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ msg: 'userId is required' });

    try {
        await WhatsappManager.stopWhatsApp(userId);
        res.json({ msg: 'Disconnected successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Route: GET /api/whatsapp/status
// Desc: Get current connection status
router.get('/status', async (req, res) => {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ msg: 'userId is required' });

    try {
        const user = await User.findById(userId);
        res.json({ isConnected: user ? user.isConnected : false });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
