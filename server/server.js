require('dotenv').config();
const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');

// Import essential routes
const authRoutes = require('./routes/authRoutes');
const dataRoutes = require('./routes/dataRoutes');
const venueRoutes = require('./routes/venueRoutes');
const aiRoutes = require('./routes/aiRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const userRoutes = require('./routes/userRoutes');
const leadRoutes = require('./routes/leadRoutes');
const planRoutes = require('./routes/planRoutes');
const couponRoutes = require('./routes/couponRoutes');
const accessRoutes = require('./routes/accessRoutes');
const quotationRoutes = require('./routes/quotationRoutes');
const configController = require('./controllers/configController');
const { automateLeadStatus, automatePaymentReminders, automateProfileReminders, automateGSheetSync } = require('./utils/cronJobs');
const { fixAppwriteSchema } = require('./utils/schemaFix');

// Run schema verification on startup
fixAppwriteSchema().catch(err => console.error('Schema fix failed:', err.message));

// Initialize Cron Jobs
// automateLeadStatus(); // Disabled: Do not auto-lost leads
// automatePaymentReminders();
// automateProfileReminders();
automateGSheetSync();

const app = express();
const PORT = process.env.PORT || 5005;

// Trust proxy for Cloudflare
app.set('trust proxy', 1);

// Security Headers (CSP is relaxed to avoid breaking Appwrite/Razorpay)
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false, // Disable for now to ensure Razorpay/Appwrite isn't broken
}));

// Prevent Cloudflare from caching API routes
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// CORS must run before rate limiters so preflight OPTIONS and 429 responses include CORS headers
const allowedOrigins = [
  'https://partner.partydial.com',
  'https://admin.partydial.com',
  'https://partydial.com',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://192.168.1.4:3003',
  'http://192.168.1.4:3000',
  'http://192.168.1.23:3000',
  'http://192.168.1.11:3000',
  'http://localhost:5173'
];

const extraAllowedOrigins = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin) || extraAllowedOrigins.includes(origin)) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && (host === 'partydial.com' || host.endsWith('.partydial.com'))) {
      return true;
    }
    if (process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(cors({
  origin: function (origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    console.warn('CORS blocked origin:', origin);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with']
}));

// Apply rate limiters after CORS
app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(morgan('dev'));

// Debug middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url} - Origin: ${req.headers.origin}`);
  next();
});

// Routes
app.get('/', (req, res) => {
  res.json({ message: "Welcome to PartyDial API - Powered by Appwrite" });
});

// Appwrite APIs
app.use('/api/auth', authRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/access', accessRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/support', require('./routes/supportRoutes'));
app.use('/api/claims', require('./routes/claimAppwriteRoutes'));
app.use('/api/party-bookings', require('./routes/partyBookingRoutes'));
app.use('/api/seo', require('./routes/seoRoutes'));
app.use('/api/blogs', require('./routes/blogRoutes'));
app.get('/api/config', configController.getPublicConfig);

// Optional: Fallback for undefined routes
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });

// Only listen locally, otherwise export for Vercel
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;

