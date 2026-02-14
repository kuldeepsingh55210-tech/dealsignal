const mongoose = require('mongoose');
const Lead = require('./models/Lead');
require('dotenv').config();

const cleanBadLeads = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        // Delete leads with phone starting with '8666' OR length > 12 OR length < 10
        const result = await Lead.deleteMany({
            $or: [
                { phone: { $regex: /^8666/ } },
                { $expr: { $gt: [{ $strLenCP: "$phone" }, 13] } }, // Allow up to 13 just in case (e.g. +91...)
                { $expr: { $lt: [{ $strLenCP: "$phone" }, 10] } }
            ]
        });

        console.log(`Deleted ${result.deletedCount} invalid leads.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

cleanBadLeads();
