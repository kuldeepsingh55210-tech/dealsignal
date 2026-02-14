const mongoose = require('mongoose');
const Lead = require('./models/Lead');
require('dotenv').config();

const forceUpdate = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        const leads = await Lead.find({});
        console.log(`Found ${leads.length} leads to process.`);

        for (const lead of leads) {
            let updated = false;

            // 1. Fix Phone
            if (lead.phone && lead.phone.includes('@')) {
                lead.phone = lead.phone.split('@')[0];
                updated = true;
                console.log(`Fixed phone for ${lead._id}`);
            }

            // 2. Fix Name
            if (!lead.name || lead.name === 'Unknown Lead') {
                lead.name = "Customer"; // Default as requested
                updated = true;
                console.log(`Fixed name for ${lead._id}`);
            }

            if (updated) {
                await lead.save();
            }
        }

        console.log('Force Update Complete.');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

forceUpdate();
