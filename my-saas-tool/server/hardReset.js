const mongoose = require('mongoose');
require('dotenv').config();
const Lead = require('./models/Lead');
const LidMapping = require('./models/LidMapping');

const resetDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected for RESET...");

        await Lead.deleteMany({});
        console.log("✅ ALL LEADS deleted.");

        await LidMapping.deleteMany({});
        console.log("✅ ALL ID MAPPINGS deleted.");

        console.log("HARD RESET COMPLETE.");
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

resetDB();
