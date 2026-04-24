const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    riskLevel: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Severe'],
        default: 'Low'
    },
    riskScore: {
        type: Number,
        required: true
    },
    effect: {
        type: String,
        required: true
    },
    category: {
        type: String
    },
    riskFor: [{
        type: String // e.g., 'diabetes', 'high_bp', 'allergy_nuts', 'heart_disease'
    }]
}, { timestamps: true });

module.exports = mongoose.model('Ingredient', ingredientSchema);
