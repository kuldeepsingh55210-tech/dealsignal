const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');

// GET /api/leads
// Get all leads for a specific user
router.get('/', async (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId) {
            return res.status(400).json({ msg: 'User ID is required' });
        }

        const leads = await Lead.find({ userId }).sort({ 'messages.timestamp': -1 }).lean();
        res.json(leads);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
