import { Hono } from 'hono'
import { cors } from 'hono/cors'
import authRoutes from './routes/authRoutes'
import venueRoutes from './routes/venueRoutes'
import leadRoutes from './routes/leadRoutes'
import paymentRoutes from './routes/paymentRoutes'
import userRoutes from './routes/userRoutes'
import planRoutes from './routes/planRoutes'
import couponRoutes from './routes/couponRoutes'
import dataRoutes from './routes/dataRoutes'
import aiRoutes from './routes/aiRoutes'
import accessRoutes from './routes/accessRoutes'
import quotationRoutes from './routes/quotationRoutes'
import configRoutes from './routes/configRoutes'
import claimRoutes from './routes/claimRoutes'
import partyBookingRoutes from './routes/partyBookingRoutes'
import blogRoutes from './routes/blogRoutes'
import seoRoutes from './routes/seoRoutes'
import supportRoutes from './routes/supportRoutes'

const app = new Hono()

// Apply CORS dynamically based on allowed origins from Env
app.use('/*', async (c, next) => {
  const allowedOriginsStr = c.env.ALLOWED_ORIGINS || '';
  const allowedOrigins = allowedOriginsStr.split(',').map(o => o.trim());
  
  const corsMiddleware = cors({
    origin: (origin) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return origin;
      }
      try {
        const parsed = new URL(origin);
        const host = parsed.hostname.toLowerCase();
        if (host === 'partydial.com' || host.endsWith('.partydial.com') || host === 'localhost' || host === '127.0.0.1') {
          return origin;
        }
      } catch {
        // ignore invalid origin header
      }
      return null;
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'x-requested-with'],
    credentials: true,
  })
  
  return corsMiddleware(c, next)
})

app.use('/api/*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  c.header('Pragma', 'no-cache')
})

app.get('/', (c) => {
  return c.json({ message: 'Welcome to PartyDial API - Powered by Cloudflare Workers & Hono' })
})

// Setup routes mapping
app.route('/api/auth', authRoutes)
app.route('/api/venues', venueRoutes)
app.route('/api/leads', leadRoutes)
app.route('/api/payments', paymentRoutes)
app.route('/api/users', userRoutes)
app.route('/api/plans', planRoutes)
app.route('/api/coupons', couponRoutes)
app.route('/api/data', dataRoutes)
app.route('/api/ai', aiRoutes)
app.route('/api/access', accessRoutes)
app.route('/api/quotations', quotationRoutes)
app.route('/api/claims', claimRoutes)
app.route('/api/config', configRoutes)
app.route('/api/party-bookings', partyBookingRoutes)
app.route('/api/blogs', blogRoutes)
app.route('/api/seo', seoRoutes)
app.route('/api/support', supportRoutes)

// Realtime Route - Forward to Durable Object
app.all('/api/realtime', async (c) => {
  const id = c.env.REALTIME_DO.idFromName("global");
  const obj = c.env.REALTIME_DO.get(id);
  return obj.fetch(c.req.raw);
});

app.notFound((c) => {
  return c.json({ status: 'error', message: `Route not found: ${c.req.method} ${c.req.path}` }, 404);
});

export default app;

// Export Durable Object class so Cloudflare can bind it
export { RealtimeDO } from './durable-object.js';
