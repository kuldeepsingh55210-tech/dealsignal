require('dotenv').config();
const mongoose = require('mongoose');
const Lead = require('./models/Lead');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dealsignal';

async function resetDatabase() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Reset');

        const result = await Lead.deleteMany({});
        console.log(`Deleted ${result.deletedCount} leads.`);

        console.log('DATABASE FULLY RESET - 0 LEADS REMAINING');
    } catch (err) {
        console.error('Reset Error:', err);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

resetDatabase();
