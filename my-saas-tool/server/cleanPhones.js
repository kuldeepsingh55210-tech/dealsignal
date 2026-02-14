const mongoose = require('mongoose');
const Lead = require('./models/Lead');
require('dotenv').config();

const cleanPhones = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        const leads = await Lead.find({});
        console.log(`Found ${leads.length} leads to check.`);

        let updatedCount = 0;
        for (const lead of leads) {
            if (lead.phone && lead.phone.includes('@')) {
                const newPhone = lead.phone.split('@')[0];
                lead.phone = newPhone;
                // Also check if name is Unknown Lead and update it? 
                // No, user only asked to display phone if name is unknown, not overwrite DB name.
                await lead.save();
                updatedCount++;
                console.log(`Updated ${lead._id}: ${newPhone}`);
            }
        }

        console.log(`Cleanup Complete. Updated ${updatedCount} leads.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

cleanPhones();
