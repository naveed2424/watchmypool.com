export interface Profile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  timezone: string;
  companyName: string;
  businessAddress: string;
  businessPhone: string;
  businessEmail: string;
  website: string;
  logoDataUrl: string;
  reportFooterText: string;
  defaultUnitSystem: 'imperial' | 'metric';
  defaultCurrency: 'USD' | 'GBP' | 'EUR' | 'AUD';
  role: 'user' | 'admin';
  marketingOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: number;
  profileId: number;
  plan: 'trial' | 'solo' | 'pro';
  billingCycle: 'monthly' | 'annual';
  status: 'trialing' | 'active' | 'past_due' | 'canceled';
  poolLimit: number;
  trialStartsAt: string;
  trialEndsAt: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeConfigured?: boolean;
}

export interface Customer {
  id: number;
  customerCode: string;
  firstName: string;
  lastName: string;
  businessName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  notes: string;
  createdAt: string;
  poolCount?: number;
  visitCount?: number;
}

export interface Pool {
  id: number;
  customerId: number;
  customerName?: string;
  name: string;
  address: string;
  poolType: string;
  volume: number | null;
  volumeUnit: 'gallons' | 'litres';
  waterType: string;
  surfaceType: string;
  filtrationType: string;
  approxDepth: string;
  notes: string;
  createdAt: string;
  visitCount?: number;
  lastVisitDate?: string | null;
}

export interface WaterReading {
  ph: string | null;
  freeChlorine: string | null;
  totalChlorine: string | null;
  combinedChlorine: string | null;
  totalAlkalinity: string | null;
  calciumHardness: string | null;
  cyanuricAcid: string | null;
  salt: string | null;
  waterTemp: string | null;
  tempUnit: 'F' | 'C';
}

export interface CompletedTask {
  id?: number;
  taskName: string;
  isCustom: boolean;
}

export interface ChemicalRecord {
  id?: number;
  productName: string;
  productType: string;
  quantity: string;
  unit: string;
  notes: string;
}

export interface VisitPhoto {
  id?: number;
  category: 'before' | 'after' | 'equipment' | 'problem';
  caption: string;
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ServiceReport {
  id: number;
  visitId: number;
  reportRef: string;
  generatedAt: string;
  updatedAt: string;
  lastEmailedTo: string | null;
  lastEmailedAt: string | null;
}

export interface SharedToken {
  id: number;
  reportId: number;
  label: string;
  expiresAt: string;
  revokedAt: string | null;
  viewCount: number;
  createdAt: string;
}

export interface ServiceVisitDetail {
  id: number;
  customerId: number;
  poolId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  poolName: string;
  poolAddress: string;
  poolType: string;
  waterType: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  technicianName: string;
  visitType: string;
  status: 'draft' | 'completed';
  generalNotes: string;
  createdAt: string;
  updatedAt: string;
  readings: WaterReading | null;
  tasks: CompletedTask[];
  chemicals: ChemicalRecord[];
  photos: VisitPhoto[];
  report: ServiceReport | null;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalCustomers: number;
  totalPools: number;
  visitsThisMonth: number;
  reportsGenerated: number;
  draftReports: number;
  poolLimit: number;
  plan: string;
  trialEndsAt: string | null;
  recentVisits: Array<{
    id: number;
    visitDate: string;
    visitType: string;
    status: string;
    customerName: string;
    poolName: string;
    reportId: number | null;
    reportRef: string | null;
  }>;
  unreadNotifications: number;
}
