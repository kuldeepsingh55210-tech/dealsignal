const mongoose = require('mongoose');

const LidMappingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lid: {
        type: String,
        required: true,
        unique: true
    },
    realJid: {
        type: String,
        required: true
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
});

// Compound index to ensure uniqueness per user (though LID should be globally unique, scoping to user is safer for SaaS)
LidMappingSchema.index({ userId: 1, lid: 1 }, { unique: true });

module.exports = mongoose.model('LidMapping', LidMappingSchema, 'id_mappings');
