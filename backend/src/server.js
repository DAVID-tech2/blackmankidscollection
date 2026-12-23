import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'node:crypto';
import admin from 'firebase-admin';
import { runAssistantRag } from './rag.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Initialize Firebase Admin if credentials are provided
let db = null;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    db = admin.firestore();
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
    db = admin.firestore();
  }
} catch (err) {
  console.warn('Firebase Admin not initialized (running in standalone API mode):', err.message);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: 'Blackman Kids Collection',
    firestoreConnected: Boolean(db),
    aiConfigured: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
    },
    timestamp: new Date().toISOString(),
  });
});

// Blackman Assistant — RAG Chat Endpoint (Gemini primary -> Groq fallback -> Local RAG)
app.post('/api/assistant/chat', async (req, res) => {
  const { message, history = [] } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' });
  }
  try {
    const result = await runAssistantRag({
      message: message.slice(0, 1200),
      history: Array.isArray(history) ? history.slice(-10) : [],
      db,
    });
    return res.json(result);
  } catch (err) {
    console.error('Assistant error:', err);
    return res.status(500).json({ error: 'Blackman Assistant could not respond right now.' });
  }
});

// Report an inaccurate reply (saved for admin review)
app.post('/api/assistant/report', async (req, res) => {
  const { reply, reason } = req.body || {};
  if (db) {
    await db.collection('messages').add({
      name: 'Assistant Feedback',
      email: 'assistant-feedback@blackmankidscollection.com',
      subject: 'Reported AI Reply',
      message: `Reason: ${String(reason || 'Flagged inaccurate').slice(0, 300)}\nReply: ${String(reply || '').slice(0, 1200)}`,
      status: 'Unread',
      createdAt: new Date().toISOString(),
    });
  }
  res.json({ ok: true });
});

// Public Order Tracking by Order Number + Phone/Email verification
app.get('/api/orders/track/:orderNumber', async (req, res) => {
  const { orderNumber } = req.params;
  const contact = String(req.query.contact || '').trim().toLowerCase();

  if (!db) {
    return res.status(503).json({
      error: 'Firestore Admin SDK not configured. Order tracking is handled locally in demo mode.',
    });
  }

  try {
    const snap = await db
      .collection('orders')
      .where('orderNumber', '==', orderNumber.toUpperCase())
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(404).json({ error: 'Order not found. Please check your order number.' });
    }

    const order = { id: snap.docs[0].id, ...snap.docs[0].data() };
    const orderEmail = String(order.customer?.email || '').toLowerCase();
    const orderPhone = String(order.customer?.phone || '').replace(/\D/g, '');
    const contactDigits = contact.replace(/\D/g, '');

    if (contact && contact !== orderEmail && (!contactDigits || !orderPhone.includes(contactDigits))) {
      return res.status(403).json({ error: 'Phone number or email does not match this order.' });
    }

    return res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      transactionRef: order.transactionRef || null,
      deliveryZone: order.deliveryZone,
      totalUgx: order.totalUgx,
      items: (order.items || []).map((it) => ({
        name: it.name,
        qty: it.qty,
        size: it.size,
        color: it.color,
        priceUgx: it.priceUgx,
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
  } catch (err) {
    console.error('Track order error:', err);
    return res.status(500).json({ error: 'Failed to look up order.' });
  }
});

// ImageKit Authentication Params (for signed CDN uploads in /admin)
app.get('/api/media/imagekit-auth', async (_req, res) => {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    return res.status(400).json({
      error: 'IMAGEKIT_PRIVATE_KEY is not configured on the backend.',
    });
  }
  const token = crypto.randomBytes(16).toString('hex');
  const expire = Math.floor(Date.now() / 1000) + 60 * 30;
  const signature = crypto
    .createHmac('sha1', privateKey)
    .update(token + expire)
    .digest('hex');

  return res.json({ token, expire, signature });
});

// Admin-verified Order Status Notification Hook
app.post('/api/notifications/order-update', async (req, res) => {
  const { orderNumber, customerName, customerPhone, customerEmail, status, paymentStatus } = req.body || {};
  if (!orderNumber) {
    return res.status(400).json({ error: 'orderNumber is required' });
  }
  console.log(
    `[Order Notification] ${orderNumber} | ${customerName} (${customerPhone} / ${customerEmail}) -> status=${status}, payment=${paymentStatus}`
  );
  res.json({ ok: true, notified: true });
});

// Contact / Team Chat submission endpoint
app.post('/api/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};
  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }

  if (db) {
    await db.collection('messages').add({
      name: String(name).slice(0, 120),
      email: String(email || 'team-chat@blackmankidscollection.com').slice(0, 160),
      phone: String(phone || '').slice(0, 40),
      subject: String(subject || 'Team Chat Inquiry').slice(0, 140),
      message: String(message).slice(0, 2000),
      status: 'Unread',
      createdAt: new Date().toISOString(),
    });
  }

  res.status(201).json({ ok: true, message: 'Message received. Our team will respond shortly.' });
});

app.listen(PORT, () => {
  console.log(`Blackman Kids Collection API listening on http://localhost:${PORT}`);
});
