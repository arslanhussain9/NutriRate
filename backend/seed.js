const mongoose = require('mongoose');
const Ingredient = require('./models/Ingredient');
require('dotenv').config();

const rawCategories = {
  "Basic Natural Ingredients": {
    riskLevel: "Low", riskScore: 0, effect: "Base carbohydrate", riskFor: [],
    items: ["Rice", "Corn", "Oats", "Barley", "Millet", "Ragi", "Jowar", "Besan", "Soy flour", "Semolina", "Potato starch", "Tapioca starch"],
    overrides: { 
        "Wheat": { riskFor: ["gluten_allergy"] }, 
        "Maida": { riskLevel: "Medium", riskScore: -1, effect: "Refined flour", riskFor: ["diabetes", "weight_gain"] },
        "Maida (refined flour)": { name: "maida", riskLevel: "Medium", riskScore: -1, effect: "Refined flour", riskFor: ["diabetes", "weight_gain"] }
    }
  },
  "Sugars & Sweeteners": {
    riskLevel: "High", riskScore: -2, effect: "Added sugar/sweetener", riskFor: ["diabetes", "obesity"],
    items: ["Sugar", "Brown sugar", "Jaggery", "Glucose syrup", "Fructose", "Sucrose", "Maltose", "Dextrose", "Corn syrup", "High fructose corn syrup (HFCS)", "High fructose corn syrup", "Artificial sweeteners", "Aspartame", "Saccharin", "Sucralose", "Acesulfame potassium"],
    overrides: { 
        "Honey": { riskLevel: "Medium", riskScore: -0.5, effect: "Natural sweetener" }, 
        "Stevia": { riskLevel: "Low", riskScore: 0, effect: "Natural zero-calorie sweetener", riskFor: [] } 
    }
  },
  "Salts & Flavor Enhancers": {
    riskLevel: "High", riskScore: -1.5, effect: "High Sodium", riskFor: ["high_bp"],
    items: ["Salt", "Black salt", "Rock salt", "Sea salt", "Disodium inosinate", "Disodium guanylate", "Yeast extract"],
    overrides: { 
        "MSG": { riskLevel: "Severe", riskScore: -2 },
        "MSG (Monosodium glutamate)": { name: "msg", riskLevel: "Severe", riskScore: -2 } 
    }
  },
  "Oils & Fats": {
    riskLevel: "Medium", riskScore: -1, effect: "Processed Fat", riskFor: ["heart_disease", "cholesterol"],
    items: ["Palm oil", "Palmolein oil", "Soybean oil", "Sunflower oil", "Mustard oil", "Coconut oil", "Rice bran oil", "Vegetable oil", "Butter", "Ghee", "Margarine", "Vanaspati"],
    overrides: { 
        "Olive oil": { riskLevel: "Low", riskScore: 1, effect: "Healthy Fat", riskFor: [] }, 
        "Hydrogenated vegetable oil": { riskLevel: "Severe", riskScore: -3, effect: "Trans Fat" } 
    }
  },
  "Dairy Ingredients": {
    riskLevel: "Low", riskScore: 0, effect: "Dairy", riskFor: ["lactose_intolerance"],
    items: ["Milk solids", "Milk powder", "Skimmed milk powder", "Whey protein", "Casein", "Cheese solids", "Butter solids", "Cream", "Lactose"]
  },
  "Spices & Natural Flavor Ingredients": {
    riskLevel: "Low", riskScore: 1, effect: "Natural antioxidant/flavor", riskFor: [],
    items: ["Turmeric", "Chili powder", "Coriander powder", "Cumin", "Black pepper", "Cardamom", "Cinnamon", "Clove", "Nutmeg", "Ginger powder", "Garlic powder", "Onion powder", "Mint extract"]
  },
  "Vegetable & Fruit Ingredients": {
    riskLevel: "Low", riskScore: 1, effect: "Natural nutrient", riskFor: [],
    items: ["Tomato powder", "Tomato paste", "Potato flakes", "Dehydrated vegetables", "Fruit pulp", "Fruit concentrate", "Lemon extract", "Orange extract", "Apple pulp", "Banana powder"]
  },
  "Preservatives": {
    riskLevel: "High", riskScore: -1.5, effect: "Chemical Preservative", riskFor: [],
    items: ["Sodium benzoate (INS 211)", "Potassium sorbate (INS 202)", "Calcium propionate (INS 282)", "Sodium nitrate", "Sodium nitrite", "Sulphur dioxide", "BHA", "BHT", "TBHQ"]
  },
  "Artificial Colors": {
    riskLevel: "High", riskScore: -1.5, effect: "Artificial Color", riskFor: ["hyperactivity"],
    items: ["Tartrazine (INS 102)", "Sunset Yellow (INS 110)", "Carmoisine (INS 122)", "Ponceau 4R (INS 124)", "Brilliant Blue (INS 133)", "Erythrosine (INS 127)"]
  },
  "Artificial Flavours": {
    riskLevel: "Medium", riskScore: -1, effect: "Artificial Flavor", riskFor: [],
    items: ["Nature identical flavouring substances", "Artificial vanilla flavour", "Chocolate flavour", "Strawberry flavour", "Mango flavour", "Pineapple flavour", "Mixed fruit flavour"]
  },
  "Emulsifiers": {
    riskLevel: "Medium", riskScore: -0.5, effect: "Emulsifier", riskFor: [],
    items: ["Lecithin (INS 322)", "Mono and diglycerides (INS 471)", "Polysorbate 80", "Sorbitan monostearate"]
  },
  "Stabilizers & Thickeners": {
    riskLevel: "Medium", riskScore: -0.5, effect: "Thickener", riskFor: [],
    items: ["Xanthan gum (INS 415)", "Guar gum (INS 412)", "Carrageenan (INS 407)", "Pectin", "Gelatin", "Agar agar", "Modified starch"]
  },
  "Acidity Regulators": {
    riskLevel: "Low", riskScore: -0.5, effect: "Acidity Regulator", riskFor: [],
    items: ["Citric acid (INS 330)", "Acetic acid", "Lactic acid", "Malic acid", "Tartaric acid", "Sodium citrate"]
  },
  "Raising Agents": {
    riskLevel: "Low", riskScore: 0, effect: "Raising Agent", riskFor: [],
    items: ["Baking soda", "Baking powder", "Ammonium bicarbonate", "Yeast"]
  },
  "Nuts & Seeds": {
    riskLevel: "Low", riskScore: 1, effect: "Healthy Fats & Protein", riskFor: ["nut_allergy"],
    items: ["Almond", "Cashew", "Peanut", "Walnut", "Pistachio", "Sesame seeds", "Flax seeds", "Chia seeds"]
  },
  "Protein Sources": {
    riskLevel: "Low", riskScore: 1, effect: "Added Protein", riskFor: [],
    items: ["Soy protein isolate", "Pea protein", "Whey protein", "Milk protein", "Egg protein"]
  },
  "Chocolate & Cocoa Ingredients": {
    riskLevel: "Low", riskScore: 0.5, effect: "Cocoa", riskFor: [],
    items: ["Cocoa powder", "Cocoa butter", "Chocolate liquor", "Dark chocolate solids"]
  },
  "Ready-Food Additives": {
    riskLevel: "Medium", riskScore: -1, effect: "Processed Additive", riskFor: [],
    items: ["Hydrolyzed vegetable protein", "Maltodextrin", "Corn starch solids", "Modified corn starch"]
  },
  "Common Allergen Ingredients": {
    riskLevel: "Medium", riskScore: 0, effect: "Common Allergen", riskFor: ["allergy"],
    items: ["Milk", "Soy", "Gluten", "Tree nuts", "Egg", "Fish", "Shellfish", "Sesame"]
  },
  "Anti-Caking Agents": {
    riskLevel: "Medium", riskScore: -0.5, effect: "Anti-Caking Agent", riskFor: [],
    items: ["Silicon dioxide", "Calcium silicate"]
  },
  "Humectants": {
    riskLevel: "Medium", riskScore: -0.5, effect: "Humectant", riskFor: [],
    items: ["Glycerol", "Sorbitol", "Propylene glycol"]
  },
  "Fortified Nutrients": {
    riskLevel: "Low", riskScore: 1, effect: "Fortified Vitamin/Mineral", riskFor: [],
    items: ["Iron", "Calcium", "Vitamin A", "Vitamin B complex", "Vitamin C", "Vitamin D", "Zinc", "Folic acid"]
  }
};

const finalSeedData = [];
const seenNames = new Set();

for (const [category, data] of Object.entries(rawCategories)) {
    // Process items
    for (const itemName of data.items) {
        const lowerName = itemName.toLowerCase();
        if (!seenNames.has(lowerName)) {
            finalSeedData.push({
                name: lowerName,
                category: category,
                riskLevel: data.riskLevel,
                riskScore: data.riskScore,
                effect: data.effect,
                riskFor: data.riskFor
            });
            seenNames.add(lowerName);
        }
    }
    
    // Process overrides
    if (data.overrides) {
        for (const [overrideName, overrideData] of Object.entries(data.overrides)) {
            const lowerName = (overrideData.name || overrideName).toLowerCase();
            
            if (seenNames.has(lowerName)) {
                // Update existing item
                const existingItem = finalSeedData.find(i => i.name === lowerName);
                if (existingItem) {
                    Object.assign(existingItem, overrideData);
                }
            } else {
                // Add new item
                finalSeedData.push({
                    name: lowerName,
                    category: category,
                    riskLevel: overrideData.riskLevel || data.riskLevel,
                    riskScore: overrideData.riskScore !== undefined ? overrideData.riskScore : data.riskScore,
                    effect: overrideData.effect || data.effect,
                    riskFor: overrideData.riskFor || data.riskFor
                });
                seenNames.add(lowerName);
            }
        }
    }
}

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(async () => {
        console.log("Connected to MongoDB for Seeding...");
        
        await Ingredient.deleteMany({});
        console.log("Cleared existing ingredients.");
        
        await Ingredient.insertMany(finalSeedData);
        console.log(`Successfully seeded ${finalSeedData.length} highly detailed ingredients into MongoDB!`);
        process.exit();
    })
    .catch(err => {
        console.error("Error connecting to MongoDB:", err);
        process.exit(1);
    });
