# 🌦️ WeatherSense AI

### AI-POWERED WEATHER INTELLIGENCE & DECISION PLATFORM

**Turning real-time weather data into intelligent, actionable insights.**

WeatherSense AI is an intelligent meteorological platform designed to go beyond traditional weather forecasting. It combines real-time weather information, AI-powered assistance, environmental risk analysis, interactive weather visualization, and scenario-based simulations to help users make smarter, weather-informed decisions.

<p align="center">

  **[🚀 Live Demo](https://weathersenseai-lime.vercel.app/)**

</p>

---

## ✨ Key Features

### 🌤️ Real-Time Weather Intelligence
- Live weather conditions and temperature insights.
- Dynamic weather visualization with animated particle effects.
- 24-hour forecasts with temperature, precipitation probability, and wind metrics.
- Location-based weather information and geocoding.

### 📊 Intelligent Weather Impact Analysis
- Composite weather impact scoring on a 0–100 scale.
- Risk insights for commuting, agriculture, flooding, and outdoor sports.
- Active weather alerts with severity indicators.
- Actionable weather insights for decision-making.

### 🗺️ Interactive Weather Visualization
- Interactive Leaflet-based weather maps.
- Doppler radar visualization.
- Thermal and weather-risk map layers.
- Micro-climate inspection and location exploration.

### 🤖 AI Weather Assistant
- Integrated AI chatbot available through the dashboard and floating chat widget.
- Streaming AI responses and contextual weather insights.
- Voice input and speech synthesis.
- Multiple specialized assistant modes:

| Mode | Purpose |
|---|---|
| All-Round | General weather intelligence |
| Kisan / Agri | Agriculture-focused weather insights |
| Travel & Roads | Travel and road condition assistance |
| Severe Hazards | Severe weather risk awareness |
| Best Time | Activity suitability recommendations |
| What-If Lab | Scenario-based weather exploration |

### 🧪 What-If Scenario Simulation
- Interactive weather scenario exploration.
- Physical-model-based simulation engine.
- Explore potential changes in weather conditions and their impacts.

### ⏱️ Activity & Route Intelligence
- Activity suitability analysis.
- Best-time window optimization.
- Highway and corridor waypoint weather analysis.

### 📈 Climate Analytics
- Decadal climate trend visualization.
- Historical trend exploration using Chart.js.

### ☁️ Cloud-Powered Backend
- Firebase Authentication.
- Cloud Firestore for chat sessions and user preferences.
- Firebase Cloud Functions for server-side operations.
- Serverless backend architecture.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Firebase Cloud Functions |
| Database | Firebase Cloud Firestore |
| Authentication | Firebase Authentication |
| Maps | Leaflet |
| Weather Data | Open-Meteo APIs |
| Charts | Chart.js |
| Deployment | Vercel, Firebase Hosting |

---

## 🏗️ System Architecture

WeatherSense AI follows a modular, serverless architecture.

```text
                 USER
                   |
                   v
          WEB APPLICATION
          HTML / CSS / JS
                   |
          +--------+--------+
          |        |        |
          v        v        v
       Weather   Maps    AI Assistant
        APIs    Module       |
          |        |         v
          |        |    Firebase
          |        |    Cloud Functions
          |        |         |
          +--------+---------+
                   |
                   v
             FIREBASE
          +--------+--------+
          |                 |
          v                 v
       Firestore       Authentication
```

### Core Application Modules

| Module | Responsibility |
|---|---|
| `app.js` | Application controller and event management |
| `api.js` | Weather API integration and geocoding |
| `aiChat.js` | AI assistant, grounded responses and voice features |
| `impactEngine.js` | Weather impact and risk scoring |
| `mapModule.js` | Interactive radar and risk layers |
| `simulator.js` | What-if scenario simulations |
| `bestTime.js` | Activity suitability and time optimization |
| `routePlanner.js` | Route and corridor weather analysis |
| `trends.js` | Climate trends and analytics |
| `weatherCanvas.js` | Animated weather particle effects |
| `weatherState.js` | Reactive application state and unit management |

---

## 📁 Project Structure

```text
WeatherSense/
│
├── index.html
├── vercel.json
├── firebase.json
├── .firebaserc
├── firestore.rules
├── package.json
│
├── css/
│   ├── main.css
│   └── components.css
│
├── js/
│   ├── firebaseConfig.js
│   ├── app.js
│   ├── aiChat.js
│   ├── api.js
│   ├── impactEngine.js
│   ├── mapModule.js
│   ├── simulator.js
│   ├── bestTime.js
│   ├── routePlanner.js
│   ├── trends.js
│   ├── weatherCanvas.js
│   └── weatherState.js
│
└── functions/
    ├── package.json
    └── index.js
```

---

## 🚀 Getting Started

Follow these steps to run WeatherSense AI locally.

### Prerequisites

Make sure you have:

- Git
- Node.js and npm
- A modern web browser
- A Firebase project (if using Firebase-powered features)

### 1. Clone the Repository

```bash
git clone https://github.com/Shashank-Singh-2008/WeatherSense.git

cd WeatherSense
```

### 2. Install Dependencies

```bash
npm install
```

If the Firebase Cloud Functions have separate dependencies:

```bash
cd functions
npm install
cd ..
```

### 3. Configure Firebase

Open:

```text
js/firebaseConfig.js
```

Replace the placeholder Firebase configuration with your project's configuration from the Firebase Console.

```javascript
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

**Important:** Never commit private service-account credentials, private API keys, or secrets to GitHub. Use environment variables and server-side secret management for sensitive credentials. Firebase client configuration is not a substitute for Firestore security rules or proper backend authorization.

### 4. Run Locally

You can use Python:

```bash
python -m http.server 3000
```

Or use `npx`:

```bash
npx serve .
```

Open your browser:

```text
http://localhost:3000
```

---

## ☁️ Deployment

### Option 1: Vercel

1. Open [Vercel](https://vercel.com/).
2. Import your WeatherSense GitHub repository.
3. Select **Other** as the framework preset if deploying the static frontend.
4. Configure any required environment variables and build settings.
5. Deploy the application.

### Option 2: Firebase Hosting & Cloud Functions

Install Firebase CLI:

```bash
npm install -g firebase-tools
```

Authenticate:

```bash
firebase login
```

Select your Firebase project:

```bash
firebase use YOUR_PROJECT_ID
```

Deploy:

```bash
firebase deploy
```

---

## 🔐 Backend & Security

WeatherSense AI uses Firebase services for its cloud infrastructure.

- Firebase Authentication handles user authentication.
- Cloud Firestore stores supported application data.
- Firebase Cloud Functions provide server-side functionality.
- Firestore Security Rules control database access.

Before deploying, configure and test your Firestore Security Rules and ensure sensitive operations are handled server-side.

---

## 🗺️ Future Roadmap

Potential areas for future development:

- Enhanced weather prediction and risk analysis.
- More advanced AI-powered weather insights.
- Expanded climate analytics.
- Improved location-specific weather intelligence.
- Additional scenario simulation capabilities.
- Enhanced mobile experience.

---

## 👨‍💻 Contributors & Credits

WeatherSense AI was developed as a collaborative project.

Add your team members and their respective contributions here.

**Project Lead / Development:** Shashank Singh

---

## 📄 License

Add your chosen open-source license here if you intend to distribute the project under one.

---

<p align="center">

  **WeatherSense AI**

  *Making weather data more intelligent, accessible, and actionable.*

  Built with curiosity, technology, and innovation.

</p>
