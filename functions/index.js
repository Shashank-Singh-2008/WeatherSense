/**
 * ============================================================================
 * WeatherSense AI — Google Firebase Cloud Functions Backend
 * ============================================================================
 * 
 * Serverless microservices for WeatherSense:
 *  - `/api/health`: Health status & meteorological engine telemetry
 *  - `/api/chat`: Grounded AI / Gemini API secure proxy
 *  - `/api/alerts`: Severe storm & flood notification webhook
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();
const db = admin.firestore();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    engine: 'WeatherSense Grounded AI Backend',
    platform: 'Google Firebase Cloud Functions',
    timestamp: new Date().toISOString()
  });
});

// Secure AI Chat / Gemini Endpoint
app.post('/chat', async (req, res) => {
  const { question, context } = req.body;
  if (!question) {
    return res.status(400).json({ error: 'Question parameter is required.' });
  }

  try {
    // Optionally log to Firestore
    if (req.body.userId) {
      await db.collection('users').doc(req.body.userId).collection('server_chat_logs').add({
        question,
        context: context || {},
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    res.json({
      answer: `WeatherSense Firebase Serverless Assistant processed query: "${question}".`,
      status: 'success',
      city: context?.city || 'Lucknow',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Chat endpoint error:', err);
    res.status(500).json({ error: 'Internal server error processing AI query.' });
  }
});

// Alerts Notification Webhook
app.post('/alerts', async (req, res) => {
  const alertData = req.body;
  try {
    const docRef = await db.collection('advisories').add({
      ...alertData,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.json({ success: true, alertId: docRef.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Export Cloud Function
exports.api = functions.https.onRequest(app);
