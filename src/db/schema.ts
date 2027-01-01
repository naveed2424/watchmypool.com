import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull().default(''),
    timezone: text('timezone').notNull().default('America/New_York'),
    companyName: text('company_name').notNull().default(''),
    businessAddress: text('business_address').notNull().default(''),
    businessPhone: text('business_phone').notNull().default(''),
    businessEmail: text('business_email').notNull().default(''),
    website: text('website').notNull().default(''),
    logoDataUrl: text('logo_data_url').notNull().default(''),
    reportFooterText: text('report_footer_text').notNull().default('Thank you for trusting us with your pool care.'),
    defaultUnitSystem: text('default_unit_system').notNull().default('imperial'), // 'imperial' | 'metric'
    defaultCurrency: text('default_currency').notNull().default('USD'), // 'USD' | 'GBP' | 'EUR' | 'AUD'
    role: text('role').notNull().default('user'), // 'user' | 'admin'
    marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('profiles_uid_idx').on(table.uid)],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    plan: text('plan').notNull().default('trial'), // 'trial' | 'solo' | 'pro'
    billingCycle: text('billing_cycle').notNull().default('monthly'), // 'monthly' | 'annual'
    status: text('status').notNull().default('trialing'), // 'trialing' | 'active' | 'past_due' | 'canceled'
    poolLimit: integer('pool_limit').notNull().default(5),
    trialStartsAt: timestamp('trial_starts_at').defaultNow().notNull(),
    trialEndsAt: timestamp('trial_ends_at').notNull(),
    currentPeriodEnd: timestamp('current_period_end'),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
    stripeCustomerId: text('stripe_customer_id'),
    stripeSubscriptionId: text('stripe_subscription_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('subscriptions_profile_idx').on(table.profileId)],
);

export const customers = pgTable(
  'customers',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    customerCode: text('customer_code').notNull(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    businessName: text('business_name').notNull().default(''),
    email: text('email').notNull().default(''),
    phone: text('phone').notNull().default(''),
    address: text('address').notNull().default(''),
    city: text('city').notNull().default(''),
    country: text('country').notNull().default('United States'),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('customers_profile_idx').on(table.profileId),
    index('customers_name_idx').on(table.profileId, table.lastName, table.firstName),
  ],
);

export const pools = pgTable(
  'pools',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    customerId: integer('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    address: text('address').notNull().default(''),
    poolType: text('pool_type').notNull().default('In-ground'),
    volume: integer('volume'),
    volumeUnit: text('volume_unit').notNull().default('gallons'), // 'gallons' | 'litres'
    waterType: text('water_type').notNull().default('Chlorine'),
    surfaceType: text('surface_type').notNull().default(''),
    filtrationType: text('filtration_type').notNull().default(''),
    approxDepth: text('approx_depth').notNull().default(''),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('pools_profile_idx').on(table.profileId),
    index('pools_customer_idx').on(table.customerId),
  ],
);

export const serviceVisits = pgTable(
  'service_visits',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    customerId: integer('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    poolId: integer('pool_id')
      .notNull()
      .references(() => pools.id, { onDelete: 'cascade' }),
    visitDate: text('visit_date').notNull(), // YYYY-MM-DD
    startTime: text('start_time').notNull().default(''),
    endTime: text('end_time').notNull().default(''),
    technicianName: text('technician_name').notNull().default(''),
    visitType: text('visit_type').notNull().default('Routine maintenance'),
    status: text('status').notNull().default('draft'), // 'draft' | 'completed'
    generalNotes: text('general_notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('visits_profile_idx').on(table.profileId),
    index('visits_pool_idx').on(table.poolId),
    index('visits_date_idx').on(table.profileId, table.visitDate),
  ],
);

export const waterReadings = pgTable(
  'water_readings',
  {
    id: serial('id').primaryKey(),
    visitId: integer('visit_id')
      .notNull()
      .unique()
      .references(() => serviceVisits.id, { onDelete: 'cascade' }),
    ph: numeric('ph', { precision: 4, scale: 2 }),
    freeChlorine: numeric('free_chlorine', { precision: 6, scale: 2 }),
    totalChlorine: numeric('total_chlorine', { precision: 6, scale: 2 }),
    combinedChlorine: numeric('combined_chlorine', { precision: 6, scale: 2 }),
    totalAlkalinity: numeric('total_alkalinity', { precision: 6, scale: 1 }),
    calciumHardness: numeric('calcium_hardness', { precision: 6, scale: 1 }),
    cyanuricAcid: numeric('cyanuric_acid', { precision: 6, scale: 1 }),
    salt: numeric('salt', { precision: 7, scale: 0 }),
    waterTemp: numeric('water_temp', { precision: 5, scale: 1 }),
    tempUnit: text('temp_unit').notNull().default('F'), // 'F' | 'C'
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
  },
  (table) => [index('readings_visit_idx').on(table.visitId)],
);

export const completedTasks = pgTable(
  'completed_tasks',
  {
    id: serial('id').primaryKey(),
    visitId: integer('visit_id')
      .notNull()
      .references(() => serviceVisits.id, { onDelete: 'cascade' }),
    taskName: text('task_name').notNull(),
    isCustom: boolean('is_custom').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('tasks_visit_idx').on(table.visitId)],
);

export const chemicalRecords = pgTable(
  'chemical_records',
  {
    id: serial('id').primaryKey(),
    visitId: integer('visit_id')
      .notNull()
      .references(() => serviceVisits.id, { onDelete: 'cascade' }),
    productName: text('product_name').notNull(),
    productType: text('product_type').notNull().default('Other'),
    quantity: numeric('quantity', { precision: 8, scale: 2 }).notNull(),
    unit: text('unit').notNull().default('oz'),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('chemicals_visit_idx').on(table.visitId)],
);

export const visitPhotos = pgTable(
  'visit_photos',
  {
    id: serial('id').primaryKey(),
    visitId: integer('visit_id')
      .notNull()
      .references(() => serviceVisits.id, { onDelete: 'cascade' }),
    category: text('category').notNull().default('after'), // 'before' | 'after' | 'equipment' | 'problem'
    caption: text('caption').notNull().default(''),
    dataUrl: text('data_url').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('photos_visit_idx').on(table.visitId)],
);

export const serviceReports = pgTable(
  'service_reports',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    visitId: integer('visit_id')
      .notNull()
      .unique()
      .references(() => serviceVisits.id, { onDelete: 'cascade' }),
    reportRef: text('report_ref').notNull().unique(),
    generatedAt: timestamp('generated_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    lastEmailedTo: text('last_emailed_to'),
    lastEmailedAt: timestamp('last_emailed_at'),
  },
  (table) => [
    index('reports_profile_idx').on(table.profileId),
    index('reports_ref_idx').on(table.reportRef),
  ],
);

export const sharedReportTokens = pgTable(
  'shared_report_tokens',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    reportId: integer('report_id')
      .notNull()
      .references(() => serviceReports.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    label: text('label').notNull().default('Customer link'),
    expiresAt: timestamp('expires_at').notNull(),
    revokedAt: timestamp('revoked_at'),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('shared_tokens_report_idx').on(table.reportId),
    index('shared_tokens_hash_idx').on(table.tokenHash),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    message: text('message').notNull(),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('notifications_profile_idx').on(table.profileId)],
);

export const contactSubmissions = pgTable('contact_submissions', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  company: text('company').notNull().default(''),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const analyticsEvents = pgTable(
  'analytics_events',
  {
    id: serial('id').primaryKey(),
    profileId: integer('profile_id').references(() => profiles.id, { onDelete: 'set null' }),
    eventName: text('event_name').notNull(),
    path: text('path').notNull().default('/'),
    metadata: text('metadata').notNull().default('{}'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('analytics_event_idx').on(table.eventName),
    index('analytics_created_idx').on(table.createdAt),
  ],
);
