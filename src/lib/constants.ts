export const PRODUCT_NAME = 'watchmypool.com';
export const PRODUCT_DOMAIN = 'watchmypool.com';
export const PRODUCT_TAGLINE = 'Every pool visit. Properly documented.';

export const CURRENCIES = {
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
  AUD: { symbol: 'A$', rate: 1.52, label: 'AUD (A$)' },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

export const PLANS = [
  {
    id: 'trial' as const,
    name: 'Free Trial',
    audience: 'For evaluating watchmypool.com on your route',
    monthlyUsd: 0,
    annualUsd: 0,
    poolLimit: 5,
    features: [
      '14-day trial, no credit card required',
      'Up to 5 active pools',
      'Service visit recording with photo uploads',
      'Customer-ready PDF report generation',
      'Basic customer and pool history',
    ],
  },
  {
    id: 'solo' as const,
    name: 'Solo',
    audience: 'For independent pool technicians',
    monthlyUsd: 9.9,
    annualUsd: 99,
    poolLimit: 30,
    features: [
      'Up to 30 active pools',
      'Unlimited visit records and reports',
      'Customer and pool history charts',
      'Company logo and branded PDF reports',
      'Email report delivery (when SMTP/Resend configured)',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Pro',
    audience: 'For growing small service businesses',
    monthlyUsd: 19.9,
    annualUsd: 199,
    poolLimit: 100,
    features: [
      'Up to 100 active pools',
      'Advanced business report branding',
      'Revocable private customer report links with expiry',
      'Full photo history per visit',
      'Exportable account data archive (JSON)',
    ],
  },
];

export const POOL_TYPES = ['In-ground', 'Above-ground', 'Indoor', 'Outdoor', 'Commercial', 'Other'] as const;
export const WATER_TYPES = ['Chlorine', 'Saltwater', 'Other'] as const;
export const VISIT_TYPES = [
  'Routine maintenance',
  'Water testing',
  'Cleaning',
  'Equipment inspection',
  'Emergency visit',
  'Other',
] as const;

export const STANDARD_TASKS = [
  'Skimming',
  'Vacuuming',
  'Brushing',
  'Emptying skimmer baskets',
  'Cleaning pump basket',
  'Filter inspection',
  'Filter cleaning',
  'Equipment inspection',
  'Water testing',
] as const;

export const CHEMICAL_TYPES = [
  'Chlorine / Sanitizer',
  'pH Adjuster',
  'Alkalinity Adjuster',
  'Stabilizer (CYA)',
  'Calcium',
  'Salt',
  'Algaecide',
  'Shock / Oxidizer',
  'Clarifier',
  'Other',
] as const;

export const CHEMICAL_UNITS = ['oz', 'fl oz', 'lbs', 'gal', 'g', 'kg', 'mL', 'L', 'tabs', 'bags'] as const;

/**
 * Educational reference ranges published by public health / pool industry bodies (e.g. CDC Model Aquatic Health Code & PHTA).
 * Provided strictly as general reference notes — never used to classify water as safe/unsafe or prescribe dosing.
 */
export const WATER_READING_FIELDS = [
  { key: 'ph', label: 'pH', unit: '', placeholder: '7.4', refRange: 'Educational ref: 7.2 – 7.8 (CDC/PHTA)' },
  { key: 'freeChlorine', label: 'Free chlorine', unit: 'ppm', placeholder: '2.5', refRange: 'Educational ref: 1.0 – 3.0 ppm (outdoor residential)' },
  { key: 'totalChlorine', label: 'Total chlorine', unit: 'ppm', placeholder: '2.6', refRange: 'Educational ref: near free chlorine level' },
  { key: 'combinedChlorine', label: 'Combined chlorine', unit: 'ppm', placeholder: '0.1', refRange: 'Educational ref: typically < 0.2 – 0.4 ppm' },
  { key: 'totalAlkalinity', label: 'Total alkalinity', unit: 'ppm', placeholder: '100', refRange: 'Educational ref: 80 – 120 ppm' },
  { key: 'calciumHardness', label: 'Calcium hardness', unit: 'ppm', placeholder: '250', refRange: 'Educational ref: 200 – 400 ppm' },
  { key: 'cyanuricAcid', label: 'Cyanuric acid (CYA)', unit: 'ppm', placeholder: '40', refRange: 'Educational ref: 30 – 50 ppm (outdoor chlorine)' },
  { key: 'salt', label: 'Salt', unit: 'ppm', placeholder: '3200', refRange: 'Educational ref: varies by generator model' },
  { key: 'waterTemp', label: 'Water temperature', unit: 'temp', placeholder: '78', refRange: 'Recorded in °F or °C per unit settings' },
] as const;

export function formatCurrency(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const c = CURRENCIES[currency] ?? CURRENCIES.USD;
  if (amountUsd === 0) return `${c.symbol}0`;
  const converted = amountUsd * c.rate;
  const formatted = converted % 1 === 0 ? converted.toFixed(0) : converted.toFixed(2);
  return `${c.symbol}${formatted}`;
}

export interface BlogArticle {
  slug: string;
  title: string;
  category: string;
  readTime: string;
  published: string;
  excerpt: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'what-to-include-in-a-pool-service-report',
    title: 'What Every Professional Pool Service Report Should Include',
    category: 'Reporting',
    readTime: '5 min read',
    published: 'December 2026',
    excerpt: 'A clear structure for documenting water readings, maintenance tasks, added chemicals, and photos so homeowners trust every visit.',
    sections: [
      {
        heading: 'Start with clear visit identification',
        paragraphs: [
          'Every service report should display the customer name, pool name or location, service address, visit date, and the name of the technician who performed the work.',
          'Adding a unique report reference makes it straightforward to answer follow-up questions months later without digging through text messages.',
        ],
      },
      {
        heading: 'Record only measurements you actually took',
        paragraphs: [
          'Reliable records leave blank fields blank instead of inserting assumptions. If you tested pH, free chlorine, and total alkalinity during a routine stop, list those values alongside their units.',
          'Over time, accurate chronological entries reveal seasonal patterns and help technicians spot equipment drift early.',
        ],
      },
      {
        heading: 'Pair task checklists with concise notes and photos',
        paragraphs: [
          'Homeowners appreciate knowing when baskets were emptied, walls were brushed, or a pressure gauge climbed higher than usual. A clear after-service photo confirms visual condition immediately.',
        ],
      },
    ],
  },
  {
    slug: 'switching-from-paper-door-hangers-to-digital-logs',
    title: 'Switching From Paper Door Hangers to Digital Pool Logs',
    category: 'Operations',
    readTime: '4 min read',
    published: 'December 2026',
    excerpt: 'How independent pool technicians keep verifiable service histories without spending evenings typing summaries.',
    sections: [
      {
        heading: 'Paper slips disappear in the rain and wind',
        paragraphs: [
          'Door hangers leave no searchable backup for your business. When a customer asks whether salt was added three visits ago, you need a timestamped record you can retrieve in seconds.',
        ],
      },
      {
        heading: 'Keep your mobile workflow under 60 seconds',
        paragraphs: [
          'Digital reporting only sticks when it is faster than handwriting a card. Select the pool, enter the readings you measured, tap completed tasks, attach a photo, and generate the PDF right beside the deck.',
        ],
      },
    ],
  },
  {
    slug: 'understanding-water-testing-log-history',
    title: 'Why Chronological Water Testing Logs Matter',
    category: 'Water Testing',
    readTime: '6 min read',
    published: 'November 2026',
    excerpt: 'Tracking pH, chlorine, alkalinity, and stabilizer trends over multiple weeks helps explain sudden changes clearly.',
    sections: [
      {
        heading: 'Single snapshots miss the pattern',
        paragraphs: [
          'A single reading tells you what the water looked like at one moment. Viewing several visits side by side highlights gradual shifts from heavy rainfall, bather load, evaporation, or UV exposure.',
        ],
      },
      {
        heading: 'Separate reference ranges from professional advice',
        paragraphs: [
          'Published reference ranges from bodies such as the CDC and PHTA offer helpful educational context. Local conditions, pool surface materials, and manufacturer specifications always require professional judgement.',
        ],
      },
    ],
  },
];
