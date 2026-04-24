const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        default: 'Unknown Product'
    },
    barcode: {
        type: String,
        required: true,
        unique: true
    },
    rating: {
        type: Number,
        required: true
    },
    ingredients: [{
        type: String
    }],
    nutrition: {
        type: mongoose.Schema.Types.Mixed
    },
    ingredientsAnalyzed: [{
        name: String,
        riskLevel: String,
        riskScore: Number,
        effect: String
    }],
    extractedText: String
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
