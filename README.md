# 🍏 NutriRate AI

NutriRate AI is an intelligent web application designed to help families make healthier food choices. By simply scanning the ingredient label of any packaged food, NutriRate leverages **Google Cloud Vision API** to instantly extract the ingredients and cross-references them against a robust, dynamically-learning MongoDB database of over 120+ ingredients.

It calculates an instant "Health Score" and raises custom alerts based on your family's specific health conditions (e.g., Diabetes, Hypertension, Nut Allergies).

## ✨ Key Features
* **AI Image Scanning (OCR):** Upload a picture of any ingredient label, and Google Cloud Vision AI will extract the text with near-perfect accuracy.
* **Smart Risk Analysis:** Ingredients are matched against a comprehensive database to flag High-Risk additives, Preservatives, and Artificial Colors.
* **Family Health Profiles:** Set up profiles for family members with specific conditions. The system will issue a personalized warning if an ingredient triggers a condition (e.g., Sugar for Diabetics).
* **Auto-Learning Database:** Every new product scanned is automatically saved to MongoDB. The next time anyone scans that barcode, the results load instantly without hitting the AI API again!

## 🛠️ Technology Stack
* **Frontend:** Vanilla JavaScript, HTML5, CSS3 (Fully Responsive)
* **Backend:** Node.js, Express.js
* **Database:** MongoDB (via Mongoose)
* **AI Integration:** Google Cloud Vision API

## 🚀 Installation & Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/arslanhussain9/NutriRate.git
   cd NutriRate
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the `backend` folder and add your credentials:
   ```env
   GOOGLE_CLOUD_API_KEY=your_google_cloud_api_key_here
   MONGO_URI=mongodb://localhost:27017/nutrirate
   PORT=5000
   ```

4. **Seed the Database**
   Populate your local MongoDB with the starter database of 120+ classified ingredients:
   ```bash
   node seed.js
   ```

5. **Start the Servers**
   * **Backend:** Keep your terminal in the `backend` folder and run `npm run dev`.
   * **Frontend:** Open a new terminal in the `frontend` folder and run `npx serve`.

## 🗄️ Database Structure
The project uses the following MongoDB collections:
* **Users:** Authentication and account details.
* **Family Members:** Links dependents to a User with their specific health conditions.
* **Products:** Auto-caches scanned products, their barcodes, and their final health ratings.
* **Ingredients:** The core dictionary of 120+ ingredients, storing risk levels and nutritional effects.
