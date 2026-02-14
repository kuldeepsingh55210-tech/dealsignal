const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const API_URL = 'http://localhost:5000/api/leads'; // Adjust port if needed

const TestAPI = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const user = await User.findOne({});
        if (!user) {
            console.log("No user found in DB to test with.");
            process.exit(0);
        }

        console.log(`Testing API for User: ${user._id}`);
        // Login not really needed for internal test if we hardcode or just hit the route if it's protected? 
        // Wait, the route extracts userId from query or body? 
        // looking at frontend: axios.get(`/api/leads?userId=${userId}`);

        try {
            const res = await axios.get(`${API_URL}?userId=${user._id}`);
            console.log("API Status: ", res.status);
            console.log("Leads Found: ", res.data.length);

            if (res.data.length > 0) {
                const lead = res.data[0];
                console.log("Sample Lead Data Check:");
                console.log(" - Name:", lead.name);
                console.log(" - Phone:", lead.phone);
                console.log(" - Status:", lead.status);
                console.log(" - Answers Included?", !!lead.answers);

                if (lead.phone && typeof lead.phone === 'string' && !lead.phone.includes('@')) {
                    console.log("PASS: Phone format looks clean.");
                } else {
                    console.log("FAIL: Phone format issue.");
                }
            } else {
                console.log("No leads to verify structure.");
            }

        } catch (apiError) {
            console.error("API Request Failed:", apiError.message);
        }

        process.exit();

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

TestAPI();
