const mongoose = require('mongoose');

const LeadSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: true
    },
    chatId: {
        type: String,
        required: true // The raw ID from WhatsApp (LID or JID) used for replying
    },
    phone: {
        type: String,
        required: true // The display number (Real 10-digit number)
    },
    status: {
        type: String,
        enum: ['Hot', 'Cold', 'Warm'],
        default: 'Cold'
    },
    messages: [{
        sender: String, // 'user' or 'lead'
        text: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    currentQuestionIndex: {
        type: Number,
        default: 0
    },
    lastActivity: {
        type: Date,
        default: Date.now
    },
    answers: {
        type: Map,
        of: String,
        default: {}
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Lead', LeadSchema);
