const mongoose = require('mongoose');
const Lead = require('./models/Lead');
require('dotenv').config();

const cleanLidLeads = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        // Delete leads where phone is likely an LID
        // 1. Starts with 8666, 5926 (common LID prefixes)
        // 2. Length > 14 digits (Real numbers are shorter +91...)

        const result = await Lead.deleteMany({
            $or: [
                { phone: { $regex: /^8666/ } },
                { phone: { $regex: /^5926/ } },
                { $expr: { $gt: [{ $strLenCP: "$phone" }, 14] } }
            ]
        });

        console.log(`Deleted ${result.deletedCount} LID/Invalid leads.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

cleanLidLeads();
