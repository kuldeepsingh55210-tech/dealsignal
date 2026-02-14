const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./models/User'); // Adjust path as needed

const MONGO_URI = 'mongodb://localhost:27017/dealsignal';

async function debug() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('DB Connected');

        const user = await User.findOne();
        if (!user) {
            console.log('No user found to test with.');
            process.exit(1);
        }

        console.log(`Testing connect for User: ${user._id}`);

        try {
            const res = await axios.post('http://localhost:5000/api/whatsapp/connect', { userId: user._id });
            console.log('Response:', res.data);
        } catch (apiErr) {
            console.error('API Error Status:', apiErr.response?.status);
            console.error('API Error Data:', JSON.stringify(apiErr.response?.data, null, 2));
        }

    } catch (e) {
        console.error('Script Error:', e);
    } finally {
        await mongoose.disconnect();
    }
}

debug();
