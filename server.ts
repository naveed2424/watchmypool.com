import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { z } from 'zod';
import { and, count, desc, eq, ilike, isNull, or } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  analyticsEvents,
  chemicalRecords,
  completedTasks,
  customers,
  notifications,
  pools,
  profiles,
  serviceReports,
  serviceVisits,
  sharedReportTokens,
  subscriptions,
  visitPhotos,
  waterReadings,
} from './src/db/schema.ts';
import {
  createContactMessage,
  generateReportRef,
  getActiveSharedReportByToken,
  getDashboardSummary,
  getOrCreateProfile,
  getVisitDetailById,
  hashToken,
  listCustomersWithCounts,
  listPoolsWithDetails,
  recordAnalyticsEvent,
} from './src/db/queries.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '12mb' }));

// Simple in-memory sliding-window rate limiter for sensitive public endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

const isStripeConfigured = Boolean(process.env['STRIPE_SECRET_KEY']);
const isEmailConfigured = Boolean(process.env['RESEND_API_KEY']);

function parsePositiveInt(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !/^\d+$/.test(val)) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function nullableNumString(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (s === '') return null;
  const num = Number(s);
  if (!Number.isFinite(num)) return null;
  return String(num);
}

function isSafeImageDataUrl(url: string): boolean {
  if (!url) return true;
  return (
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

async function resolveProfile(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? '';
  const name = typeof req.user!.name === 'string' ? req.user!.name : '';
  return getOrCreateProfile(uid, email, name);
}

// ---------------------------------------------------------------------------
// PUBLIC ROUTES
// ---------------------------------------------------------------------------

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    stripeConfigured: isStripeConfigured,
    emailConfigured: isEmailConfigured,
  });
});

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(180),
  company: z.string().trim().max(160).optional().default(''),
  message: z.string().trim().min(5).max(3000),
});

app.post('/api/contact', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`contact:${ip}`, 10, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    return;
  }
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required fields with a valid email address.' });
    return;
  }
  try {
    await createContactMessage(parsed.data);
    res.status(201).json({ ok: true, message: 'Message received. We will reply shortly.' });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to send message.' });
  }
});

const analyticsSchema = z.object({
  eventName: z.string().trim().min(1).max(64),
  path: z.string().trim().max(200).optional().default('/'),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().default({}),
});

app.post('/api/analytics', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`analytics:${ip}`, 60, 60 * 1000)) {
    res.status(429).json({ ok: false });
    return;
  }
  const parsed = analyticsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false });
    return;
  }
  await recordAnalyticsEvent(parsed.data.eventName, parsed.data.path, null, parsed.data.metadata);
  res.json({ ok: true });
});

app.get('/api/shared-reports/:token', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`share:${ip}`, 30, 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests. Please try again later.' });
    return;
  }
  const token = String(req.params['token'] || '').trim();
  if (token.length < 20 || token.length > 128) {
    res.status(404).json({ error: 'Report link not found.' });
    return;
  }
  try {
    const result = await getActiveSharedReportByToken(token);
    if (!result) {
      res.status(404).json({ error: 'Report link not found.' });
      return;
    }
    if ('error' in result) {
      const msg =
        result.error === 'revoked'
          ? 'This report link has been revoked by the service provider.'
          : 'This report link has expired. Please request a fresh link from your technician.';
      res.status(410).json({ error: msg, code: result.error });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to load report.' });
  }
});

// Stripe webhook placeholder verification endpoint
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req: Request, res: Response) => {
  const secret = process.env['STRIPE_WEBHOOK_SECRET'];
  if (!secret) {
    res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
    return;
  }
  const signature = req.headers['stripe-signature'];
  if (!signature || typeof signature !== 'string') {
    res.status(400).json({ error: 'Missing webhook signature.' });
    return;
  }
  // Signature verification should use stripe.webhooks.constructEvent once Stripe secret keys are added.
  res.status(200).json({ received: true });
});

// ---------------------------------------------------------------------------
// AUTHENTICATED ROUTES
// ---------------------------------------------------------------------------

app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile, subscription } = await resolveProfile(req);
    res.json({
      profile,
      subscription: {
        ...subscription,
        stripeConfigured: isStripeConfigured,
        emailConfigured: isEmailConfigured,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile.' });
  }
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().max(120).optional(),
  timezone: z.string().trim().max(80).optional(),
  companyName: z.string().trim().max(160).optional(),
  businessAddress: z.string().trim().max(300).optional(),
  businessPhone: z.string().trim().max(60).optional(),
  businessEmail: z.string().trim().max(180).optional(),
  website: z.string().trim().max(240).optional(),
  logoDataUrl: z.string().max(1_500_000).optional(),
  reportFooterText: z.string().trim().max(300).optional(),
  defaultUnitSystem: z.enum(['imperial', 'metric']).optional(),
  defaultCurrency: z.enum(['USD', 'GBP', 'EUR', 'AUD']).optional(),
  marketingOptIn: z.boolean().optional(),
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile fields.' });
    return;
  }
  if (parsed.data.logoDataUrl !== undefined && !isSafeImageDataUrl(parsed.data.logoDataUrl)) {
    res.status(400).json({ error: 'Logo must be a valid PNG, JPEG, or WebP image.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [updated] = await db
      .update(profiles)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profile.id))
      .returning();
    res.json({ profile: updated });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

app.delete('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    await db.delete(profiles).where(eq(profiles.id, profile.id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Account deletion failed:', err);
    res.status(500).json({ error: 'Failed to delete account data.' });
  }
});

app.get('/api/export', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile, subscription } = await resolveProfile(req);
    const custRows = await db.select().from(customers).where(eq(customers.profileId, profile.id));
    const poolRows = await db.select().from(pools).where(eq(pools.profileId, profile.id));
    const visitRows = await db.select().from(serviceVisits).where(eq(serviceVisits.profileId, profile.id));
    const reportRows = await db.select().from(serviceReports).where(eq(serviceReports.profileId, profile.id));

    res.setHeader('Content-Disposition', 'attachment; filename="watchmypool-export.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      profile: {
        email: profile.email,
        fullName: profile.fullName,
        companyName: profile.companyName,
        businessAddress: profile.businessAddress,
        businessPhone: profile.businessPhone,
        businessEmail: profile.businessEmail,
        website: profile.website,
        timezone: profile.timezone,
        defaultUnitSystem: profile.defaultUnitSystem,
        defaultCurrency: profile.defaultCurrency,
      },
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        poolLimit: subscription.poolLimit,
      },
      customers: custRows,
      pools: poolRows,
      visits: visitRows,
      reports: reportRows,
    });
  } catch (err) {
    console.error('Export failed:', err);
    res.status(500).json({ error: 'Failed to export data.' });
  }
});

app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const summary = await getDashboardSummary(profile.id);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load dashboard.' });
  }
});

// ---------------------------------------------------------------------------
// CUSTOMERS CRUD
// ---------------------------------------------------------------------------

const customerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  businessName: z.string().trim().max(160).optional().default(''),
  email: z.string().trim().max(180).optional().default(''),
  phone: z.string().trim().max(60).optional().default(''),
  address: z.string().trim().max(260).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).optional().default('United States'),
  notes: z.string().trim().max(2000).optional().default(''),
});

app.get('/api/customers', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const rows = await listCustomersWithCounts(profile.id);
    const q = String(req.query['q'] || '').trim().toLowerCase();
    const filtered = q
      ? rows.filter((c) =>
          `${c.firstName} ${c.lastName} ${c.businessName} ${c.email} ${c.city} ${c.customerCode}`
            .toLowerCase()
            .includes(q),
        )
      : rows;
    res.json({ customers: filtered });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch customers.' });
  }
});

app.post('/api/customers', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'First name and last name are required.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const customerCode = `C-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const [created] = await db
      .insert(customers)
      .values({
        profileId: profile.id,
        customerCode,
        ...parsed.data,
      })
      .returning();
    await recordAnalyticsEvent('customer_created', '/app/customers', profile.id);
    res.status(201).json({ customer: created });
  } catch (err) {
    console.error('Create customer failed:', err);
    res.status(500).json({ error: 'Failed to create customer.' });
  }
});

app.get('/api/customers/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid customer ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.profileId, profile.id)));
    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const customerPools = await listPoolsWithDetails(profile.id, id);
    const visits = await db
      .select({
        id: serviceVisits.id,
        visitDate: serviceVisits.visitDate,
        visitType: serviceVisits.visitType,
        status: serviceVisits.status,
        poolName: pools.name,
        reportId: serviceReports.id,
        reportRef: serviceReports.reportRef,
      })
      .from(serviceVisits)
      .innerJoin(pools, eq(serviceVisits.poolId, pools.id))
      .leftJoin(serviceReports, eq(serviceReports.visitId, serviceVisits.id))
      .where(and(eq(serviceVisits.profileId, profile.id), eq(serviceVisits.customerId, id)))
      .orderBy(desc(serviceVisits.visitDate), desc(serviceVisits.id));

    res.json({ customer, pools: customerPools, visits });
  } catch (err) {
    console.error('Fetch customer detail failed:', err);
    res.status(500).json({ error: 'Failed to load customer details.' });
  }
});

app.patch('/api/customers/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid customer ID.' });
    return;
  }
  const parsed = customerSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid customer fields.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [updated] = await db
      .update(customers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(customers.id, id), eq(customers.profileId, profile.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: updated });
  } catch (err) {
    console.error('Update customer failed:', err);
    res.status(500).json({ error: 'Failed to update customer.' });
  }
});

app.delete('/api/customers/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid customer ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const deleted = await db
      .delete(customers)
      .where(and(eq(customers.id, id), eq(customers.profileId, profile.id)))
      .returning({ id: customers.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete customer failed:', err);
    res.status(500).json({ error: 'Failed to delete customer.' });
  }
});

// ---------------------------------------------------------------------------
// POOLS CRUD (with server-side subscription poolLimit enforcement)
// ---------------------------------------------------------------------------

const poolSchema = z.object({
  customerId: z.number().int().positive(),
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().max(260).optional().default(''),
  poolType: z.string().trim().max(60).optional().default('In-ground'),
  volume: z.number().int().positive().max(10_000_000).nullable().optional(),
  volumeUnit: z.enum(['gallons', 'litres']).optional().default('gallons'),
  waterType: z.string().trim().max(40).optional().default('Chlorine'),
  surfaceType: z.string().trim().max(80).optional().default(''),
  filtrationType: z.string().trim().max(80).optional().default(''),
  approxDepth: z.string().trim().max(60).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

app.get('/api/pools', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const customerIdParam = req.query['customerId'] ? parsePositiveInt(String(req.query['customerId'])) : undefined;
    const rows = await listPoolsWithDetails(profile.id, customerIdParam ?? undefined);
    const q = String(req.query['q'] || '').trim().toLowerCase();
    const filtered = q
      ? rows.filter((p) =>
          `${p.name} ${p.customerName} ${p.address} ${p.poolType} ${p.waterType}`.toLowerCase().includes(q),
        )
      : rows;
    res.json({ pools: filtered });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch pools.' });
  }
});

app.post('/api/pools', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = poolSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a customer and enter a pool name.' });
    return;
  }
  try {
    const { profile, subscription } = await resolveProfile(req);

    // Ensure customer belongs to authenticated user
    const [cust] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(and(eq(customers.id, parsed.data.customerId), eq(customers.profileId, profile.id)));
    if (!cust) {
      res.status(404).json({ error: 'Selected customer was not found.' });
      return;
    }

    // Backend enforcement of subscription pool limit
    const [currentCountRow] = await db
      .select({ value: count() })
      .from(pools)
      .where(eq(pools.profileId, profile.id));
    const currentPools = Number(currentCountRow?.value ?? 0);
    const limit = subscription?.poolLimit ?? 5;
    if (currentPools >= limit) {
      res.status(403).json({
        error: `Your current plan (${subscription?.plan ?? 'trial'}) supports up to ${limit} active pools. Upgrade in Subscription settings to add more pools.`,
        code: 'POOL_LIMIT_REACHED',
      });
      return;
    }

    const [created] = await db
      .insert(pools)
      .values({
        profileId: profile.id,
        ...parsed.data,
        volume: parsed.data.volume ?? null,
      })
      .returning();

    await recordAnalyticsEvent('pool_created', '/app/pools', profile.id);
    res.status(201).json({ pool: created });
  } catch (err) {
    console.error('Create pool failed:', err);
    res.status(500).json({ error: 'Failed to create pool.' });
  }
});

app.get('/api/pools/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid pool ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [row] = await db
      .select({
        pool: pools,
        customerFirst: customers.firstName,
        customerLast: customers.lastName,
        customerEmail: customers.email,
      })
      .from(pools)
      .innerJoin(customers, eq(pools.customerId, customers.id))
      .where(and(eq(pools.id, id), eq(pools.profileId, profile.id)));

    if (!row) {
      res.status(404).json({ error: 'Pool not found.' });
      return;
    }

    const visits = await db
      .select({
        visit: serviceVisits,
        reading: waterReadings,
        report: serviceReports,
      })
      .from(serviceVisits)
      .leftJoin(waterReadings, eq(waterReadings.visitId, serviceVisits.id))
      .leftJoin(serviceReports, eq(serviceReports.visitId, serviceVisits.id))
      .where(and(eq(serviceVisits.profileId, profile.id), eq(serviceVisits.poolId, id)))
      .orderBy(desc(serviceVisits.visitDate), desc(serviceVisits.id));

    const history = visits.map((v) => ({
      id: v.visit.id,
      visitDate: v.visit.visitDate,
      technicianName: v.visit.technicianName,
      visitType: v.visit.visitType,
      status: v.visit.status,
      generalNotes: v.visit.generalNotes,
      reportId: v.report?.id ?? null,
      reportRef: v.report?.reportRef ?? null,
      readings: v.reading
        ? {
            ph: v.reading.ph,
            freeChlorine: v.reading.freeChlorine,
            totalAlkalinity: v.reading.totalAlkalinity,
            calciumHardness: v.reading.calciumHardness,
            cyanuricAcid: v.reading.cyanuricAcid,
            salt: v.reading.salt,
            waterTemp: v.reading.waterTemp,
            tempUnit: v.reading.tempUnit,
          }
        : null,
    }));

    res.json({
      pool: {
        ...row.pool,
        customerName: `${row.customerFirst} ${row.customerLast}`.trim(),
        customerEmail: row.customerEmail,
      },
      history,
    });
  } catch (err) {
    console.error('Fetch pool detail failed:', err);
    res.status(500).json({ error: 'Failed to load pool history.' });
  }
});

app.patch('/api/pools/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid pool ID.' });
    return;
  }
  const parsed = poolSchema.omit({ customerId: true }).partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pool fields.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [updated] = await db
      .update(pools)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(pools.id, id), eq(pools.profileId, profile.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Pool not found.' });
      return;
    }
    res.json({ pool: updated });
  } catch (err) {
    console.error('Update pool failed:', err);
    res.status(500).json({ error: 'Failed to update pool.' });
  }
});

app.delete('/api/pools/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid pool ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const deleted = await db
      .delete(pools)
      .where(and(eq(pools.id, id), eq(pools.profileId, profile.id)))
      .returning({ id: pools.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Pool not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete pool failed:', err);
    res.status(500).json({ error: 'Failed to delete pool.' });
  }
});

// ---------------------------------------------------------------------------
// SERVICE VISITS CRUD
// ---------------------------------------------------------------------------

const visitPayloadSchema = z.object({
  customerId: z.number().int().positive(),
  poolId: z.number().int().positive(),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().max(16).optional().default(''),
  endTime: z.string().max(16).optional().default(''),
  technicianName: z.string().trim().max(120).optional().default(''),
  visitType: z.string().trim().max(80).optional().default('Routine maintenance'),
  status: z.enum(['draft', 'completed']).optional().default('draft'),
  generalNotes: z.string().max(5000).optional().default(''),
  readings: z
    .object({
      ph: z.union([z.string(), z.number(), z.null()]).optional(),
      freeChlorine: z.union([z.string(), z.number(), z.null()]).optional(),
      totalChlorine: z.union([z.string(), z.number(), z.null()]).optional(),
      combinedChlorine: z.union([z.string(), z.number(), z.null()]).optional(),
      totalAlkalinity: z.union([z.string(), z.number(), z.null()]).optional(),
      calciumHardness: z.union([z.string(), z.number(), z.null()]).optional(),
      cyanuricAcid: z.union([z.string(), z.number(), z.null()]).optional(),
      salt: z.union([z.string(), z.number(), z.null()]).optional(),
      waterTemp: z.union([z.string(), z.number(), z.null()]).optional(),
      tempUnit: z.enum(['F', 'C']).optional().default('F'),
    })
    .optional(),
  tasks: z
    .array(
      z.object({
        taskName: z.string().trim().min(1).max(160),
        isCustom: z.boolean().optional().default(false),
      }),
    )
    .max(50)
    .optional()
    .default([]),
  chemicals: z
    .array(
      z.object({
        productName: z.string().trim().min(1).max(160),
        productType: z.string().trim().max(80).optional().default('Other'),
        quantity: z.union([z.string(), z.number()]),
        unit: z.string().trim().max(24).optional().default('oz'),
        notes: z.string().trim().max(400).optional().default(''),
      }),
    )
    .max(30)
    .optional()
    .default([]),
  photos: z
    .array(
      z.object({
        category: z.enum(['before', 'after', 'equipment', 'problem']).optional().default('after'),
        caption: z.string().trim().max(240).optional().default(''),
        dataUrl: z.string().max(1_800_000),
        mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
        sizeBytes: z.number().int().min(0).max(2_000_000).optional().default(0),
      }),
    )
    .max(8)
    .optional()
    .default([]),
});

async function saveVisitChildren(visitId: number, data: z.infer<typeof visitPayloadSchema>) {
  // Replace water readings
  if (data.readings) {
    const clean = {
      ph: nullableNumString(data.readings.ph),
      freeChlorine: nullableNumString(data.readings.freeChlorine),
      totalChlorine: nullableNumString(data.readings.totalChlorine),
      combinedChlorine: nullableNumString(data.readings.combinedChlorine),
      totalAlkalinity: nullableNumString(data.readings.totalAlkalinity),
      calciumHardness: nullableNumString(data.readings.calciumHardness),
      cyanuricAcid: nullableNumString(data.readings.cyanuricAcid),
      salt: nullableNumString(data.readings.salt),
      waterTemp: nullableNumString(data.readings.waterTemp),
      tempUnit: data.readings.tempUnit || 'F',
    };
    const hasAny = Object.entries(clean).some(([k, v]) => k !== 'tempUnit' && v !== null);
    await db.delete(waterReadings).where(eq(waterReadings.visitId, visitId));
    if (hasAny) {
      await db.insert(waterReadings).values({ visitId, ...clean });
    }
  }

  // Replace completed tasks
  await db.delete(completedTasks).where(eq(completedTasks.visitId, visitId));
  if (data.tasks.length > 0) {
    await db.insert(completedTasks).values(
      data.tasks.map((t) => ({
        visitId,
        taskName: t.taskName,
        isCustom: Boolean(t.isCustom),
      })),
    );
  }

  // Replace chemical records
  await db.delete(chemicalRecords).where(eq(chemicalRecords.visitId, visitId));
  const validChems = data.chemicals
    .map((c) => ({ ...c, qtyStr: nullableNumString(c.quantity) }))
    .filter((c) => c.qtyStr !== null);
  if (validChems.length > 0) {
    await db.insert(chemicalRecords).values(
      validChems.map((c) => ({
        visitId,
        productName: c.productName,
        productType: c.productType,
        quantity: c.qtyStr!,
        unit: c.unit,
        notes: c.notes,
      })),
    );
  }

  // Replace photos (strictly validate data URL prefix)
  await db.delete(visitPhotos).where(eq(visitPhotos.visitId, visitId));
  const safePhotos = data.photos.filter((p) => isSafeImageDataUrl(p.dataUrl));
  if (safePhotos.length > 0) {
    await db.insert(visitPhotos).values(
      safePhotos.map((p) => ({
        visitId,
        category: p.category,
        caption: p.caption,
        dataUrl: p.dataUrl,
        mimeType: p.mimeType,
        sizeBytes: p.sizeBytes,
      })),
    );
  }
}

app.get('/api/visits', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const statusFilter = String(req.query['status'] || '').trim();
    const cond =
      statusFilter === 'draft' || statusFilter === 'completed'
        ? and(eq(serviceVisits.profileId, profile.id), eq(serviceVisits.status, statusFilter))
        : eq(serviceVisits.profileId, profile.id);

    const rows = await db
      .select({
        id: serviceVisits.id,
        visitDate: serviceVisits.visitDate,
        startTime: serviceVisits.startTime,
        visitType: serviceVisits.visitType,
        technicianName: serviceVisits.technicianName,
        status: serviceVisits.status,
        customerName: customers.firstName,
        customerLast: customers.lastName,
        poolName: pools.name,
        poolId: pools.id,
        customerId: customers.id,
        reportId: serviceReports.id,
        reportRef: serviceReports.reportRef,
      })
      .from(serviceVisits)
      .innerJoin(customers, eq(serviceVisits.customerId, customers.id))
      .innerJoin(pools, eq(serviceVisits.poolId, pools.id))
      .leftJoin(serviceReports, eq(serviceReports.visitId, serviceVisits.id))
      .where(cond)
      .orderBy(desc(serviceVisits.visitDate), desc(serviceVisits.id));

    const q = String(req.query['q'] || '').trim().toLowerCase();
    const visits = rows
      .map((r) => ({
        id: r.id,
        visitDate: r.visitDate,
        startTime: r.startTime,
        visitType: r.visitType,
        technicianName: r.technicianName,
        status: r.status,
        customerName: `${r.customerName} ${r.customerLast}`.trim(),
        poolName: r.poolName,
        poolId: r.poolId,
        customerId: r.customerId,
        reportId: r.reportId ?? null,
        reportRef: r.reportRef ?? null,
      }))
      .filter((v) =>
        q ? `${v.customerName} ${v.poolName} ${v.visitType} ${v.reportRef || ''}`.toLowerCase().includes(q) : true,
      );

    res.json({ visits });
  } catch (err) {
    console.error('List visits failed:', err);
    res.status(500).json({ error: 'Failed to fetch service visits.' });
  }
});

app.post('/api/visits', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = visitPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your visit details and try again.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [pool] = await db
      .select({ id: pools.id, customerId: pools.customerId })
      .from(pools)
      .where(and(eq(pools.id, parsed.data.poolId), eq(pools.profileId, profile.id)));
    if (!pool || pool.customerId !== parsed.data.customerId) {
      res.status(404).json({ error: 'Pool and customer mismatch or not found.' });
      return;
    }

    const [created] = await db
      .insert(serviceVisits)
      .values({
        profileId: profile.id,
        customerId: parsed.data.customerId,
        poolId: parsed.data.poolId,
        visitDate: parsed.data.visitDate,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        technicianName: parsed.data.technicianName,
        visitType: parsed.data.visitType,
        status: parsed.data.status,
        generalNotes: parsed.data.generalNotes,
      })
      .returning();

    await saveVisitChildren(created.id, parsed.data);

    let report = null;
    if (parsed.data.status === 'completed') {
      const reportRef = await generateReportRef();
      const [rep] = await db
        .insert(serviceReports)
        .values({
          profileId: profile.id,
          visitId: created.id,
          reportRef,
        })
        .returning();
      report = rep;
      await db.insert(notifications).values({
        profileId: profile.id,
        title: 'Service report ready',
        message: `Report ${reportRef} was generated for visit on ${parsed.data.visitDate}.`,
      });
      await recordAnalyticsEvent('report_generated', '/app/visits', profile.id);
    }

    const detail = await getVisitDetailById(profile.id, created.id);
    res.status(201).json({ visit: detail, report });
  } catch (err) {
    console.error('Create visit failed:', err);
    res.status(500).json({ error: 'Failed to save service visit.' });
  }
});

app.get('/api/visits/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid visit ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const detail = await getVisitDetailById(profile.id, id);
    if (!detail) {
      res.status(404).json({ error: 'Service visit not found.' });
      return;
    }
    res.json({ visit: detail });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load visit.' });
  }
});

app.patch('/api/visits/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid visit ID.' });
    return;
  }
  const parsed = visitPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your visit details.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [existing] = await db
      .select()
      .from(serviceVisits)
      .where(and(eq(serviceVisits.id, id), eq(serviceVisits.profileId, profile.id)));
    if (!existing) {
      res.status(404).json({ error: 'Service visit not found.' });
      return;
    }

    await db
      .update(serviceVisits)
      .set({
        customerId: parsed.data.customerId,
        poolId: parsed.data.poolId,
        visitDate: parsed.data.visitDate,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        technicianName: parsed.data.technicianName,
        visitType: parsed.data.visitType,
        status: parsed.data.status,
        generalNotes: parsed.data.generalNotes,
        updatedAt: new Date(),
      })
      .where(and(eq(serviceVisits.id, id), eq(serviceVisits.profileId, profile.id)));

    await saveVisitChildren(id, parsed.data);

    // Ensure report exists & update timestamp when completed
    const [existingReport] = await db
      .select()
      .from(serviceReports)
      .where(eq(serviceReports.visitId, id));
    if (existingReport) {
      await db
        .update(serviceReports)
        .set({ updatedAt: new Date() })
        .where(eq(serviceReports.id, existingReport.id));
    } else if (parsed.data.status === 'completed') {
      const reportRef = await generateReportRef();
      await db.insert(serviceReports).values({
        profileId: profile.id,
        visitId: id,
        reportRef,
      });
      await recordAnalyticsEvent('report_generated', '/app/visits', profile.id);
    }

    const detail = await getVisitDetailById(profile.id, id);
    res.json({ visit: detail });
  } catch (err) {
    console.error('Update visit failed:', err);
    res.status(500).json({ error: 'Failed to update service visit.' });
  }
});

app.delete('/api/visits/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid visit ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const deleted = await db
      .delete(serviceVisits)
      .where(and(eq(serviceVisits.id, id), eq(serviceVisits.profileId, profile.id)))
      .returning({ id: serviceVisits.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Service visit not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete visit failed:', err);
    res.status(500).json({ error: 'Failed to delete service visit.' });
  }
});

// ---------------------------------------------------------------------------
// REPORTS, SHARE TOKENS & EMAIL DELIVERY
// ---------------------------------------------------------------------------

app.get('/api/reports', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const rows = await db
      .select({
        id: serviceReports.id,
        visitId: serviceReports.visitId,
        reportRef: serviceReports.reportRef,
        generatedAt: serviceReports.generatedAt,
        updatedAt: serviceReports.updatedAt,
        lastEmailedTo: serviceReports.lastEmailedTo,
        lastEmailedAt: serviceReports.lastEmailedAt,
        visitDate: serviceVisits.visitDate,
        visitType: serviceVisits.visitType,
        customerName: customers.firstName,
        customerLast: customers.lastName,
        customerEmail: customers.email,
        poolName: pools.name,
      })
      .from(serviceReports)
      .innerJoin(serviceVisits, eq(serviceReports.visitId, serviceVisits.id))
      .innerJoin(customers, eq(serviceVisits.customerId, customers.id))
      .innerJoin(pools, eq(serviceVisits.poolId, pools.id))
      .where(eq(serviceReports.profileId, profile.id))
      .orderBy(desc(serviceReports.generatedAt));

    res.json({
      reports: rows.map((r) => ({
        ...r,
        customerName: `${r.customerName} ${r.customerLast}`.trim(),
      })),
    });
  } catch (err) {
    console.error('List reports failed:', err);
    res.status(500).json({ error: 'Failed to fetch reports.' });
  }
});

app.post('/api/reports/:visitId/generate', requireAuth, async (req: AuthRequest, res: Response) => {
  const visitId = parsePositiveInt(req.params['visitId']);
  if (!visitId) {
    res.status(400).json({ error: 'Invalid visit ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [visit] = await db
      .select()
      .from(serviceVisits)
      .where(and(eq(serviceVisits.id, visitId), eq(serviceVisits.profileId, profile.id)));
    if (!visit) {
      res.status(404).json({ error: 'Visit not found.' });
      return;
    }

    const [existing] = await db
      .select()
      .from(serviceReports)
      .where(eq(serviceReports.visitId, visitId));

    let report;
    if (existing) {
      [report] = await db
        .update(serviceReports)
        .set({ updatedAt: new Date() })
        .where(eq(serviceReports.id, existing.id))
        .returning();
    } else {
      const reportRef = await generateReportRef();
      [report] = await db
        .insert(serviceReports)
        .values({ profileId: profile.id, visitId, reportRef })
        .returning();
      await db
        .update(serviceVisits)
        .set({ status: 'completed', updatedAt: new Date() })
        .where(eq(serviceVisits.id, visitId));
      await recordAnalyticsEvent('report_generated', '/app/reports', profile.id);
    }

    res.json({ report });
  } catch (err) {
    console.error('Generate report failed:', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
});

app.get('/api/reports/:reportId/tokens', requireAuth, async (req: AuthRequest, res: Response) => {
  const reportId = parsePositiveInt(req.params['reportId']);
  if (!reportId) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const tokens = await db
      .select({
        id: sharedReportTokens.id,
        reportId: sharedReportTokens.reportId,
        label: sharedReportTokens.label,
        expiresAt: sharedReportTokens.expiresAt,
        revokedAt: sharedReportTokens.revokedAt,
        viewCount: sharedReportTokens.viewCount,
        createdAt: sharedReportTokens.createdAt,
      })
      .from(sharedReportTokens)
      .where(and(eq(sharedReportTokens.reportId, reportId), eq(sharedReportTokens.profileId, profile.id)))
      .orderBy(desc(sharedReportTokens.createdAt));
    res.json({ tokens });
  } catch (err) {
    console.error('List share tokens failed:', err);
    res.status(500).json({ error: 'Failed to load sharing links.' });
  }
});

const shareTokenSchema = z.object({
  label: z.string().trim().max(80).optional().default('Customer report link'),
  expiresInDays: z.number().int().min(1).max(365).optional().default(30),
});

app.post('/api/reports/:reportId/tokens', requireAuth, async (req: AuthRequest, res: Response) => {
  const reportId = parsePositiveInt(req.params['reportId']);
  if (!reportId) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  const parsed = shareTokenSchema.safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid link expiry settings.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [report] = await db
      .select()
      .from(serviceReports)
      .where(and(eq(serviceReports.id, reportId), eq(serviceReports.profileId, profile.id)));
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000);

    const [created] = await db
      .insert(sharedReportTokens)
      .values({
        profileId: profile.id,
        reportId: report.id,
        tokenHash,
        label: parsed.data.label,
        expiresAt,
      })
      .returning({
        id: sharedReportTokens.id,
        reportId: sharedReportTokens.reportId,
        label: sharedReportTokens.label,
        expiresAt: sharedReportTokens.expiresAt,
        revokedAt: sharedReportTokens.revokedAt,
        viewCount: sharedReportTokens.viewCount,
        createdAt: sharedReportTokens.createdAt,
      });

    res.status(201).json({
      token: created,
      rawToken,
      sharePath: `/report/${rawToken}`,
    });
  } catch (err) {
    console.error('Create share token failed:', err);
    res.status(500).json({ error: 'Failed to create private share link.' });
  }
});

app.delete('/api/reports/tokens/:tokenId', requireAuth, async (req: AuthRequest, res: Response) => {
  const tokenId = parsePositiveInt(req.params['tokenId']);
  if (!tokenId) {
    res.status(400).json({ error: 'Invalid link ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const updated = await db
      .update(sharedReportTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(sharedReportTokens.id, tokenId), eq(sharedReportTokens.profileId, profile.id)))
      .returning({ id: sharedReportTokens.id });
    if (!updated.length) {
      res.status(404).json({ error: 'Link not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Revoke token failed:', err);
    res.status(500).json({ error: 'Failed to revoke share link.' });
  }
});

const emailReportSchema = z.object({
  toEmail: z.string().trim().email().max(180),
  message: z.string().trim().max(1000).optional().default(''),
});

app.post('/api/reports/:reportId/email', requireAuth, async (req: AuthRequest, res: Response) => {
  const reportId = parsePositiveInt(req.params['reportId']);
  if (!reportId) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  const parsed = emailReportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid recipient email address.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    const [report] = await db
      .select()
      .from(serviceReports)
      .where(and(eq(serviceReports.id, reportId), eq(serviceReports.profileId, profile.id)));
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    if (!process.env['RESEND_API_KEY']) {
      res.status(503).json({
        error:
          'Automated email delivery requires RESEND_API_KEY in server environment variables. Use the Download PDF or Private Share Link options below to send this report immediately.',
        code: 'EMAIL_NOT_CONFIGURED',
      });
      return;
    }

    const fromAddress = process.env['EMAIL_FROM'] || 'reports@watchmypool.com';
    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(sharedReportTokens).values({
      profileId: profile.id,
      reportId: report.id,
      tokenHash,
      label: `Emailed to ${parsed.data.toEmail}`,
      expiresAt,
    });
    const appOrigin = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const shareUrl = `${appOrigin}/report/${rawToken}`;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env['RESEND_API_KEY']}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [parsed.data.toEmail],
        subject: `Pool Service Report ${report.reportRef} — ${profile.companyName || 'watchmypool.com'}`,
        text: `${parsed.data.message || 'Your latest pool service report is ready to view.'}\n\nView report: ${shareUrl}\n\nThis private link expires in 30 days.`,
      }),
    });

    if (!emailRes.ok) {
      console.error('Resend API error:', emailRes.status);
      res.status(502).json({ error: 'Email provider rejected the message. Check your sender configuration.' });
      return;
    }

    await db
      .update(serviceReports)
      .set({ lastEmailedTo: parsed.data.toEmail, lastEmailedAt: new Date() })
      .where(eq(serviceReports.id, report.id));

    res.json({ ok: true, sharePath: `/report/${rawToken}` });
  } catch (err) {
    console.error('Email delivery failed:', err);
    res.status(500).json({ error: 'Failed to send report email.' });
  }
});

// ---------------------------------------------------------------------------
// NOTIFICATIONS & BILLING
// ---------------------------------------------------------------------------

app.get('/api/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.profileId, profile.id))
      .orderBy(desc(notifications.createdAt))
      .limit(20);
    res.json({ notifications: rows });
  } catch (err) {
    console.error('List notifications failed:', err);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    const { profile } = await resolveProfile(req);
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.profileId, profile.id)));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

const checkoutSchema = z.object({
  plan: z.enum(['solo', 'pro']),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

app.post('/api/billing/checkout', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid subscription plan selected.' });
    return;
  }
  if (!process.env['STRIPE_SECRET_KEY']) {
    res.status(503).json({
      error:
        'Stripe checkout is not yet connected. Add STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and your Stripe price IDs to the server environment to activate live card payments.',
      code: 'STRIPE_NOT_CONFIGURED',
    });
    return;
  }
  res.status(503).json({
    error: 'Configure Stripe price IDs for your target region to enable live checkout.',
    code: 'STRIPE_PRICE_MISSING',
  });
});

app.post('/api/billing/portal', requireAuth, async (_req: AuthRequest, res: Response) => {
  if (!process.env['STRIPE_SECRET_KEY']) {
    res.status(503).json({
      error: 'Stripe billing portal requires STRIPE_SECRET_KEY to be configured on the server.',
      code: 'STRIPE_NOT_CONFIGURED',
    });
    return;
  }
  res.status(503).json({
    error: 'No active Stripe customer record found for this account yet.',
    code: 'NO_STRIPE_CUSTOMER',
  });
});

// Product owner aggregate metrics (admin role only, never leaks individual tenant data)
app.get('/api/admin/metrics', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { profile } = await resolveProfile(req);
    if (profile.role !== 'admin') {
      res.status(403).json({ error: 'Restricted to product administrators.' });
      return;
    }
    const [totalProfiles] = await db.select({ value: count() }).from(profiles);
    const [totalCust] = await db.select({ value: count() }).from(customers);
    const [totalPoolsRow] = await db.select({ value: count() }).from(pools);
    const [totalReportsRow] = await db.select({ value: count() }).from(serviceReports);
    const [recentEvents] = await db.select({ value: count() }).from(analyticsEvents);
    res.json({
      totalAccounts: Number(totalProfiles?.value ?? 0),
      totalCustomers: Number(totalCust?.value ?? 0),
      totalPools: Number(totalPoolsRow?.value ?? 0),
      totalReports: Number(totalReportsRow?.value ?? 0),
      trackedEvents: Number(recentEvents?.value ?? 0),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load metrics.' });
  }
});

// Suppress unused imports warning cleanly
void ilike;
void or;
void isNull;

// ---------------------------------------------------------------------------
// VITE DEV MIDDLEWARE OR PRODUCTION STATIC SERVE
// ---------------------------------------------------------------------------

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`watchmypool.com server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
