# 🌦️ WeatherSense AI — Intelligent Meteorological & Decision Platform

> **Next-Generation Weather Intelligence Powered by AI, Real-Time Risk Scoring, What-If Scenario Simulations, Interactive Doppler Radar, and Google Firebase Backend.**

---

## 🔥 Google Firebase Backend Setup (No Docker Required)

The backend for WeatherSense runs entirely serverless on **Google Firebase** (Cloud Firestore, Authentication, and Cloud Functions), eliminating any need for local Docker containers.

### 📍 Where to Paste Your Firebase Config:
1. Open [js/firebaseConfig.js](file:///c:/Users/Shashank%20Singh/Weather_sense/js/firebaseConfig.js) in your editor.
2. In **Lines 35 – 43**, replace the placeholder `firebaseConfig` with your config from the Firebase Console:

```javascript
export const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456",
  measurementId: "G-ABCDEF1234"
};
```

---

## 🚀 Instant Deployment

### Option 1: Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new).
2. Connect your GitHub repository (`WeatherSense`).
3. Leave Framework Preset as **Other** (Static).
4. Click **Deploy**.

### Option 2: Deploy to Firebase Hosting & Cloud Functions
```bash
npm install -g firebase-tools
firebase login
firebase use your-project-id
firebase deploy
```

---

## 🌟 Application Flow & User Experience

1. **Website First (Live Dashboard)**:
   - **Hero Weather Card**: Live temperature, Doppler sync, animated particle weather canvas (rain, clouds, sunny rays).
   - **Weather Impact Score**: Real-time 0–100 composite risk scoring for commute, agriculture, flood, and sports.
   - **Active Alerts**: Official warning feeds and severity indicators.
   - **24-Hour Forecast**: Hourly temperatures, precipitation probability, and wind metrics.
   - **Live Weather & Risk Map**: Interactive Leaflet Doppler radar, thermal maps, and micro-climate inspection.

2. **Interactive Chatbot in Dashboard Window & Popup Widget**:
   - **Dashboard Window**: The *"🤖 Ask WeatherSense AI"* card inside the dashboard provides instant answers, inline AI insight box, voice input, and expand buttons.
   - **Floating Popup Chatbot**: A stylish floating action icon in the bottom-right corner with live animations, welcome tooltip invitation, streaming responses, speech synthesis, and persona modes (*All-Round*, *Kisan/Agri*, *Travel & Roads*, *Severe Hazards*, *Best Time*, *What-If Lab*).
   - **Cloud Firestore Persistence**: Chat sessions and user preferences are automatically synchronized with Firebase Cloud Firestore.

---

## 📁 Repository Structure

```
Weather_sense/
├── index.html              # Main application entry point
├── vercel.json             # Vercel static routing & caching configuration
├── firebase.json           # Firebase Hosting & Cloud Functions configuration
├── .firebaserc             # Firebase CLI project alias
├── firestore.rules         # Cloud Firestore security rules
├── package.json            # NPM configuration & preview scripts
├── css/
│   ├── main.css            # Core design system, glassmorphism & themes
│   └── components.css      # Component stylesheets & floating chatbot widget
├── js/
│   ├── firebaseConfig.js   # 📍 GOOGLE FIREBASE CONFIGURATION & FIRESTORE SYNC
│   ├── app.js              # Application controller & event management
│   ├── aiChat.js           # RAG Grounded Meteorological AI engine & voice synthesis
│   ├── api.js              # Open-Meteo live API integration & geocoding
│   ├── impactEngine.js     # Weather impact & composite risk scoring algorithms
│   ├── mapModule.js        # Leaflet Doppler radar & risk layer controller
│   ├── simulator.js        # What-If scenario physical modeling engine
│   ├── bestTime.js         # Activity suitability & window optimizer
│   ├── routePlanner.js     # Highway & corridor waypoint weather analysis
│   ├── trends.js           # Chart.js decadal climate trends & analytics
│   ├── weatherCanvas.js    # HTML5 canvas particle weather effect engine
│   └── weatherState.js     # Reactive state store & unit management
└── functions/              # Firebase Cloud Functions (Serverless Node.js Backend)
    ├── package.json        # Cloud Functions dependencies (Express, Firebase Admin)
    └── index.js            # AI API proxy, weather webhook & health endpoints
```

---

## 🛠️ Local Development

```bash
# Run locally with Python
python -m http.server 3000

# Or run with npx
npx serve .
```

Open `http://localhost:3000` in your browser.
