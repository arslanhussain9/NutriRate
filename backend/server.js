require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/nutrirate', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('Connected to MongoDB Database'))
  .catch(err => console.error('MongoDB connection error. Please ensure MongoDB is running locally:', err));

// Middleware
app.use(cors());
app.use(express.json());

// Setup Multer for Image Uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Expanded Mock Database of Ingredients (for analysis rules)
const ingredientDB = {
    'sugar': { riskLevel: 'Medium', riskScore: -1, effect: 'High Sugar Detected', riskFor: ['diabetes'] },
    'sucrose': { riskLevel: 'Medium', riskScore: -1, effect: 'Added Sugar', riskFor: ['diabetes'] },
    'corn syrup': { riskLevel: 'High', riskScore: -1.5, effect: 'High Fructose Corn Syrup', riskFor: ['diabetes'] },
    'palm oil': { riskLevel: 'Medium', riskScore: -1, effect: 'Saturated Fats', riskFor: ['heart_disease', 'high_bp'] },
    'oil': { riskLevel: 'Medium', riskScore: -0.5, effect: 'Added Fats', riskFor: [] },
    'msg': { riskLevel: 'High', riskScore: -1.5, effect: 'Contains MSG', riskFor: ['high_bp'] },
    'sodium': { riskLevel: 'High', riskScore: -1, effect: 'High Sodium', riskFor: ['high_bp', 'heart_disease'] },
    'salt': { riskLevel: 'Medium', riskScore: -0.5, effect: 'Contains Salt', riskFor: ['high_bp'] },
    'peanut': { riskLevel: 'Medium', riskScore: 0, effect: 'Contains Peanuts', riskFor: ['allergy_nuts'] },
    'almond': { riskLevel: 'Low', riskScore: +1, effect: 'Healthy Nuts', riskFor: ['allergy_nuts'] },
    'oats': { riskLevel: 'Low', riskScore: +1, effect: 'Healthy Fiber', riskFor: [] },
    'cocoa': { riskLevel: 'Low', riskScore: +1, effect: 'Antioxidants', riskFor: [] },
    'artificial color': { riskLevel: 'Medium', riskScore: -1, effect: 'Artificial Colors', riskFor: [] },
    'color': { riskLevel: 'Low', riskScore: -0.5, effect: 'Added Colors', riskFor: [] },
    'flavor': { riskLevel: 'Low', riskScore: -0.5, effect: 'Artificial Flavors', riskFor: [] },
    'wheat': { riskLevel: 'Low', riskScore: +0.5, effect: 'Contains Gluten', riskFor: [] },
    'flour': { riskLevel: 'Low', riskScore: 0, effect: 'Carbohydrates', riskFor: ['diabetes'] },
    'milk': { riskLevel: 'Low', riskScore: +0.5, effect: 'Contains Dairy', riskFor: [] },
    'water': { riskLevel: 'Low', riskScore: 0, effect: 'Base Ingredient', riskFor: [] },
    'acid': { riskLevel: 'Medium', riskScore: -0.5, effect: 'Acidity Regulator', riskFor: [] },
    'preservative': { riskLevel: 'Medium', riskScore: -1, effect: 'Contains Preservatives', riskFor: [] }
};

function processIngredients(ingredientText, familyProfiles = []) {
    const lowerIngredients = ingredientText.toLowerCase();
    const found = [];
    const warnings = [];
    let baseScore = 5;

    for (const [key, value] of Object.entries(ingredientDB)) {
        if (lowerIngredients.includes(key)) {
            found.push({ name: key, ...value });
            baseScore += value.riskScore;

            // Check against family profiles
            if (value.riskFor && value.riskFor.length > 0) {
                familyProfiles.forEach(profile => {
                    if (value.riskFor.includes(profile.condition)) {
                        warnings.push({
                            alert: `Warning: ${key.toUpperCase()} detected!`,
                            profile: `Not safe for ${profile.name} (${profile.condition.replace('_', ' ')})`
                        });
                        // Deduct extra points for family risk
                        baseScore -= 1;
                    }
                });
            }
        }
    }

    if (found.length === 0 && ingredientText.length > 3) {
        found.push({
            name: 'Unrecognized Content',
            riskLevel: 'Low',
            riskScore: 0,
            effect: 'OCR could not confidently match known ingredients.'
        });
    }

    baseScore = Math.max(0, Math.min(5, baseScore));

    return {
        rating: baseScore.toFixed(1),
        ingredientsAnalyzed: found,
        warnings: warnings,
        message: 'Analysis complete'
    };
}

const Product = require('./models/Product');

// Phase 3 & 4: Actual Image OCR Endpoint + Auto Learning (Saving to DB)
app.post('/api/analyze/image', upload.single('image'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No image provided' });
    }
    
    let familyProfiles = [];
    if (req.body.familyProfiles) {
        try {
            familyProfiles = JSON.parse(req.body.familyProfiles);
        } catch (e) {}
    }
    
    let barcode = req.body.barcode;

    try {
        console.log("Starting Google Cloud Vision API processing...");
        
        const base64Image = req.file.buffer.toString("base64");
        const apiKey = process.env.GOOGLE_CLOUD_API_KEY || process.env.GEMINI_API_KEY;
        
        const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                requests: [
                    {
                        image: { content: base64Image },
                        features: [{ type: "DOCUMENT_TEXT_DETECTION" }]
                    }
                ]
            })
        });

        const apiResult = await response.json();
        
        if (apiResult.error) {
            throw new Error(apiResult.error.message || JSON.stringify(apiResult.error));
        }

        const text = apiResult.responses[0]?.fullTextAnnotation?.text || "";
        console.log("Cloud Vision Extracted Text:", text);
        
        const result = processIngredients(text, familyProfiles);
        result.message = 'Image analyzed successfully using Google Cloud Vision API.';
        result.extractedText = text;
        
        // Auto-learning: If a barcode was provided, save this result to DB for future quick lookups!
        if (barcode && mongoose.connection.readyState === 1) {
            try {
                await Product.findOneAndUpdate(
                    { barcode: barcode },
                    { 
                        rating: parseFloat(result.rating),
                        ingredientsAnalyzed: result.ingredientsAnalyzed.map(i => ({
                            name: i.name,
                            riskLevel: i.riskLevel,
                            riskScore: i.riskScore,
                            effect: i.effect
                        })),
                        extractedText: text
                    },
                    { upsert: true, new: true }
                );
                console.log(`Saved product with barcode ${barcode} to database.`);
            } catch (dbErr) {
                console.error("Error saving to DB:", dbErr);
            }
        }
        
        res.json(result);
    } catch (error) {
        console.error("Cloud Vision Error:", error);
        res.status(500).json({ error: 'Cloud Vision API Error: ' + (error.message || error.toString()) });
    }
});

// Phase 2: Database Search Endpoint
app.post('/api/product/search', async (req, res) => {
    const { barcode, familyProfiles } = req.body;
    if (!barcode) return res.status(400).json({ error: 'Barcode is required' });
    
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ error: 'Database not connected' });
    }
    
    try {
        const product = await Product.findOne({ barcode: barcode });
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        
        // Product found, process with family profiles to get personalized warnings
        // Since we stored the raw OCR text, we can re-run the algorithm instantly!
        const result = processIngredients(product.extractedText || product.ingredientsAnalyzed.map(i => i.name).join(' '), familyProfiles || []);
        result.message = 'Product retrieved from database successfully!';
        res.json(result);
        
    } catch (err) {
        res.status(500).json({ error: 'Database search failed' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Phase 1-4 endpoints ready.`);
});
