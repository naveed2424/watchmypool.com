import crypto from 'node:crypto';
import { and, count, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  analyticsEvents,
  chemicalRecords,
  completedTasks,
  contactSubmissions,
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
} from './schema.ts';

function dbError(label: string, error: unknown): Error {
  console.error(`[DB] ${label}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

export async function getOrCreateProfile(uid: string, email: string, fullName = '') {
  try {
    const safeEmail = email || `${uid}@watchmypool.local`;
    const [profile] = await db
      .insert(profiles)
      .values({
        uid,
        email: safeEmail,
        fullName: fullName.trim(),
        businessEmail: safeEmail,
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: safeEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    const trialEnds = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await db
      .insert(subscriptions)
      .values({
        profileId: profile.id,
        plan: 'trial',
        billingCycle: 'monthly',
        status: 'trialing',
        poolLimit: 5,
        trialStartsAt: new Date(),
        trialEndsAt: trialEnds,
      })
      .onConflictDoNothing({ target: subscriptions.profileId });

    const [existingSub] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.profileId, profile.id));

    return { profile, subscription: existingSub };
  } catch (error) {
    throw dbError('getOrCreateProfile', error);
  }
}

export async function getDashboardSummary(profileId: number) {
  try {
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [custCountRow] = await db
      .select({ value: count() })
      .from(customers)
      .where(eq(customers.profileId, profileId));

    const [poolCountRow] = await db
      .select({ value: count() })
      .from(pools)
      .where(eq(pools.profileId, profileId));

    const [monthVisitsRow] = await db
      .select({ value: count() })
      .from(serviceVisits)
      .where(and(eq(serviceVisits.profileId, profileId), gte(serviceVisits.visitDate, monthStart)));

    const [reportsCountRow] = await db
      .select({ value: count() })
      .from(serviceReports)
      .where(eq(serviceReports.profileId, profileId));

    const [draftsCountRow] = await db
      .select({ value: count() })
      .from(serviceVisits)
      .where(and(eq(serviceVisits.profileId, profileId), eq(serviceVisits.status, 'draft')));

    const [unreadRow] = await db
      .select({ value: count() })
      .from(notifications)
      .where(and(eq(notifications.profileId, profileId), isNull(notifications.readAt)));

    const [sub] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.profileId, profileId));

    const recent = await db
      .select({
        id: serviceVisits.id,
        visitDate: serviceVisits.visitDate,
        visitType: serviceVisits.visitType,
        status: serviceVisits.status,
        firstName: customers.firstName,
        lastName: customers.lastName,
        poolName: pools.name,
        reportId: serviceReports.id,
        reportRef: serviceReports.reportRef,
      })
      .from(serviceVisits)
      .innerJoin(customers, eq(serviceVisits.customerId, customers.id))
      .innerJoin(pools, eq(serviceVisits.poolId, pools.id))
      .leftJoin(serviceReports, eq(serviceReports.visitId, serviceVisits.id))
      .where(eq(serviceVisits.profileId, profileId))
      .orderBy(desc(serviceVisits.visitDate), desc(serviceVisits.id))
      .limit(8);

    return {
      totalCustomers: Number(custCountRow?.value ?? 0),
      totalPools: Number(poolCountRow?.value ?? 0),
      visitsThisMonth: Number(monthVisitsRow?.value ?? 0),
      reportsGenerated: Number(reportsCountRow?.value ?? 0),
      draftReports: Number(draftsCountRow?.value ?? 0),
      poolLimit: sub?.poolLimit ?? 5,
      plan: sub?.plan ?? 'trial',
      trialEndsAt: sub?.trialEndsAt ? sub.trialEndsAt.toISOString() : null,
      unreadNotifications: Number(unreadRow?.value ?? 0),
      recentVisits: recent.map((r) => ({
        id: r.id,
        visitDate: r.visitDate,
        visitType: r.visitType,
        status: r.status,
        customerName: `${r.firstName} ${r.lastName}`.trim(),
        poolName: r.poolName,
        reportId: r.reportId ?? null,
        reportRef: r.reportRef ?? null,
      })),
    };
  } catch (error) {
    throw dbError('getDashboardSummary', error);
  }
}

export async function listCustomersWithCounts(profileId: number) {
  try {
    const rows = await db
      .select({
        id: customers.id,
        customerCode: customers.customerCode,
        firstName: customers.firstName,
        lastName: customers.lastName,
        businessName: customers.businessName,
        email: customers.email,
        phone: customers.phone,
        address: customers.address,
        city: customers.city,
        country: customers.country,
        notes: customers.notes,
        createdAt: customers.createdAt,
        poolCount: sql<number>`count(distinct ${pools.id})::int`,
        visitCount: sql<number>`count(distinct ${serviceVisits.id})::int`,
      })
      .from(customers)
      .leftJoin(pools, eq(pools.customerId, customers.id))
      .leftJoin(serviceVisits, eq(serviceVisits.customerId, customers.id))
      .where(eq(customers.profileId, profileId))
      .groupBy(customers.id)
      .orderBy(desc(customers.createdAt));

    return rows;
  } catch (error) {
    throw dbError('listCustomersWithCounts', error);
  }
}

export async function listPoolsWithDetails(profileId: number, customerId?: number) {
  try {
    const whereClause = customerId
      ? and(eq(pools.profileId, profileId), eq(pools.customerId, customerId))
      : eq(pools.profileId, profileId);

    const rows = await db
      .select({
        id: pools.id,
        customerId: pools.customerId,
        customerFirst: customers.firstName,
        customerLast: customers.lastName,
        name: pools.name,
        address: pools.address,
        poolType: pools.poolType,
        volume: pools.volume,
        volumeUnit: pools.volumeUnit,
        waterType: pools.waterType,
        surfaceType: pools.surfaceType,
        filtrationType: pools.filtrationType,
        approxDepth: pools.approxDepth,
        notes: pools.notes,
        createdAt: pools.createdAt,
        visitCount: sql<number>`count(distinct ${serviceVisits.id})::int`,
        lastVisitDate: sql<string | null>`max(${serviceVisits.visitDate})`,
      })
      .from(pools)
      .innerJoin(customers, eq(pools.customerId, customers.id))
      .leftJoin(serviceVisits, eq(serviceVisits.poolId, pools.id))
      .where(whereClause)
      .groupBy(pools.id, customers.firstName, customers.lastName)
      .orderBy(desc(pools.createdAt));

    return rows.map((r) => ({
      id: r.id,
      customerId: r.customerId,
      customerName: `${r.customerFirst} ${r.customerLast}`.trim(),
      name: r.name,
      address: r.address,
      poolType: r.poolType,
      volume: r.volume,
      volumeUnit: r.volumeUnit,
      waterType: r.waterType,
      surfaceType: r.surfaceType,
      filtrationType: r.filtrationType,
      approxDepth: r.approxDepth,
      notes: r.notes,
      createdAt: r.createdAt,
      visitCount: r.visitCount,
      lastVisitDate: r.lastVisitDate,
    }));
  } catch (error) {
    throw dbError('listPoolsWithDetails', error);
  }
}

export async function generateReportRef(): Promise<string> {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PL-${year}-${suffix}`;
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function getVisitDetailById(profileId: number | null, visitId: number) {
  try {
    const cond = profileId === null
      ? eq(serviceVisits.id, visitId)
      : and(eq(serviceVisits.id, visitId), eq(serviceVisits.profileId, profileId));

    const [row] = await db
      .select({
        visit: serviceVisits,
        customer: customers,
        pool: pools,
        report: serviceReports,
      })
      .from(serviceVisits)
      .innerJoin(customers, eq(serviceVisits.customerId, customers.id))
      .innerJoin(pools, eq(serviceVisits.poolId, pools.id))
      .leftJoin(serviceReports, eq(serviceReports.visitId, serviceVisits.id))
      .where(cond);

    if (!row) return null;

    const [reading] = await db
      .select()
      .from(waterReadings)
      .where(eq(waterReadings.visitId, visitId));

    const tasks = await db
      .select()
      .from(completedTasks)
      .where(eq(completedTasks.visitId, visitId));

    const chemicals = await db
      .select()
      .from(chemicalRecords)
      .where(eq(chemicalRecords.visitId, visitId));

    const photos = await db
      .select()
      .from(visitPhotos)
      .where(eq(visitPhotos.visitId, visitId));

    return {
      id: row.visit.id,
      profileId: row.visit.profileId,
      customerId: row.visit.customerId,
      poolId: row.visit.poolId,
      customerName: `${row.customer.firstName} ${row.customer.lastName}`.trim(),
      customerEmail: row.customer.email,
      customerPhone: row.customer.phone,
      customerAddress: [row.customer.address, row.customer.city, row.customer.country].filter(Boolean).join(', '),
      poolName: row.pool.name,
      poolAddress: row.pool.address || row.customer.address,
      poolType: row.pool.poolType,
      waterType: row.pool.waterType,
      visitDate: row.visit.visitDate,
      startTime: row.visit.startTime,
      endTime: row.visit.endTime,
      technicianName: row.visit.technicianName,
      visitType: row.visit.visitType,
      status: row.visit.status,
      generalNotes: row.visit.generalNotes,
      createdAt: row.visit.createdAt,
      updatedAt: row.visit.updatedAt,
      readings: reading
        ? {
            ph: reading.ph,
            freeChlorine: reading.freeChlorine,
            totalChlorine: reading.totalChlorine,
            combinedChlorine: reading.combinedChlorine,
            totalAlkalinity: reading.totalAlkalinity,
            calciumHardness: reading.calciumHardness,
            cyanuricAcid: reading.cyanuricAcid,
            salt: reading.salt,
            waterTemp: reading.waterTemp,
            tempUnit: reading.tempUnit,
          }
        : null,
      tasks: tasks.map((t) => ({ id: t.id, taskName: t.taskName, isCustom: t.isCustom })),
      chemicals: chemicals.map((c) => ({
        id: c.id,
        productName: c.productName,
        productType: c.productType,
        quantity: c.quantity,
        unit: c.unit,
        notes: c.notes,
      })),
      photos: photos.map((p) => ({
        id: p.id,
        category: p.category,
        caption: p.caption,
        dataUrl: p.dataUrl,
        mimeType: p.mimeType,
        sizeBytes: p.sizeBytes,
      })),
      report: row.report
        ? {
            id: row.report.id,
            visitId: row.report.visitId,
            reportRef: row.report.reportRef,
            generatedAt: row.report.generatedAt,
            updatedAt: row.report.updatedAt,
            lastEmailedTo: row.report.lastEmailedTo,
            lastEmailedAt: row.report.lastEmailedAt,
          }
        : null,
    };
  } catch (error) {
    throw dbError('getVisitDetailById', error);
  }
}

export async function recordAnalyticsEvent(
  eventName: string,
  path: string,
  profileId: number | null = null,
  metadata: Record<string, string | number | boolean> = {},
) {
  try {
    await db.insert(analyticsEvents).values({
      eventName: eventName.slice(0, 64),
      path: path.slice(0, 200),
      profileId,
      metadata: JSON.stringify(metadata).slice(0, 1000),
    });
  } catch (error) {
    console.error('[DB] recordAnalyticsEvent failed:', error);
  }
}

export async function createContactMessage(data: {
  name: string;
  email: string;
  company: string;
  message: string;
}) {
  try {
    const [row] = await db.insert(contactSubmissions).values(data).returning();
    return row;
  } catch (error) {
    throw dbError('createContactMessage', error);
  }
}

export async function getActiveSharedReportByToken(rawToken: string) {
  try {
    const tokenHash = hashToken(rawToken);
    const [tok] = await db
      .select()
      .from(sharedReportTokens)
      .where(eq(sharedReportTokens.tokenHash, tokenHash));

    if (!tok) return null;
    if (tok.revokedAt) return { error: 'revoked' as const };
    if (tok.expiresAt.getTime() < Date.now()) return { error: 'expired' as const };

    const [report] = await db
      .select()
      .from(serviceReports)
      .where(eq(serviceReports.id, tok.reportId));
    if (!report) return null;

    const visit = await getVisitDetailById(null, report.visitId);
    if (!visit) return null;

    const [owner] = await db
      .select({
        companyName: profiles.companyName,
        businessAddress: profiles.businessAddress,
        businessPhone: profiles.businessPhone,
        businessEmail: profiles.businessEmail,
        website: profiles.website,
        logoDataUrl: profiles.logoDataUrl,
        reportFooterText: profiles.reportFooterText,
      })
      .from(profiles)
      .where(eq(profiles.id, report.profileId));

    await db
      .update(sharedReportTokens)
      .set({ viewCount: tok.viewCount + 1 })
      .where(eq(sharedReportTokens.id, tok.id));

    return {
      report: {
        reportRef: report.reportRef,
        generatedAt: report.generatedAt,
        visitDate: visit.visitDate,
        startTime: visit.startTime,
        endTime: visit.endTime,
        technicianName: visit.technicianName,
        visitType: visit.visitType,
        generalNotes: visit.generalNotes,
        customerName: visit.customerName,
        poolName: visit.poolName,
        poolAddress: visit.poolAddress,
        poolType: visit.poolType,
        waterType: visit.waterType,
        readings: visit.readings,
        tasks: visit.tasks,
        chemicals: visit.chemicals,
        photos: visit.photos.map((p) => ({
          category: p.category,
          caption: p.caption,
          dataUrl: p.dataUrl,
        })),
        business: owner,
      },
    };
  } catch (error) {
    throw dbError('getActiveSharedReportByToken', error);
  }
}
