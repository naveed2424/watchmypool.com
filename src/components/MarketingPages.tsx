import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from './RouterContext.tsx';
import {
  BLOG_ARTICLES,
  CURRENCIES,
  PLANS,
  PRODUCT_DOMAIN,
  PRODUCT_NAME,
  formatCurrency,
  type CurrencyCode,
} from '../lib/constants.ts';

export function FeaturesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
          Focused Pool Service Reporting Without Bloat
        </h1>
        <p className="mt-4 text-lg text-[#62758A] leading-relaxed">
          watchmypool.com does one job exceptionally well: helping independent pool technicians and small teams document every pool visit cleanly and share customer-ready PDF reports.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {[
          {
            num: '01.',
            title: 'Customer & property records',
            body: 'Keep customer contact details, business names, addresses, notes, and associated pools neatly organised. Search across your entire route in milliseconds.',
          },
          {
            num: '02.',
            title: 'Pool profiles & unit flexibility',
            body: 'Store pool type, water type (chlorine, saltwater, other), surface, filtration, depth, and volume in US gallons or litres. Leave optional fields blank whenever you want.',
          },
          {
            num: '03.',
            title: 'Fast mobile visit recording',
            body: 'Log visit date, start/end times, technician name, visit type, water readings, completed tasks, chemical additions, compressed photos, and notes on a mobile-first screen.',
          },
          {
            num: '04.',
            title: 'Professional PDF reports',
            body: 'Download polished A4 PDF service reports featuring your company branding, unique reference number, omitted blank fields, task checkmarks, chemical tables, and embedded photos.',
          },
          {
            num: '05.',
            title: 'Revocable private report links',
            body: 'Share a report via an unpredictable token link that never exposes internal database IDs, tracks views, expires on schedule, and can be revoked instantly.',
          },
          {
            num: '06.',
            title: 'Chronological service & reading history',
            body: 'Inspect past visits per pool and view clean measurement trend charts only once enough recorded readings exist.',
          },
        ].map((item) => (
          <div key={item.num} className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-7">
            <span className="font-[JetBrains_Mono] text-xs font-semibold text-[#147DCE]">{item.num}</span>
            <h2 className="mt-2 text-xl font-bold text-[#102A43]">{item.title}</h2>
            <p className="mt-2.5 text-sm text-[#62758A] leading-relaxed">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#102A43] text-white rounded-xl p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Try watchmypool.com on your own route</h2>
          <p className="mt-1.5 text-sm text-white/75">14-day free trial for up to 5 active pools. No credit card required.</p>
        </div>
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#35B6E8] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Start free trial
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">How watchmypool.com Works</h1>
        <p className="mt-4 text-lg text-[#62758A]">
          Designed to take you from poolside arrival to a finished customer report in less than 60 seconds.
        </p>
      </div>

      <div className="space-y-6">
        {[
          {
            step: 'Step 1',
            title: 'Set up your customers and pools once',
            desc: 'Add each customer and link one or more pools with volume, water type, filtration notes, and service address. Include your company name and logo in Settings so every PDF automatically carries your branding.',
          },
          {
            step: 'Step 2',
            title: 'Record the visit right beside the deck',
            desc: 'Open Record Visit on your phone or desktop. Select the pool, enter only the water readings you measured (blank fields stay blank), check completed maintenance tasks, log any chemicals applied, and snap before/after photos.',
          },
          {
            step: 'Step 3',
            title: 'Generate the PDF and share securely',
            desc: 'Save as a draft while working or complete the visit to issue a unique report reference. Download the formatted PDF or create an expiring, revocable private report link for the pool owner.',
          },
        ].map((item) => (
          <div key={item.step} className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-7">
            <div className="text-xs font-semibold text-[#147DCE] font-[JetBrains_Mono]">{item.step}</div>
            <h2 className="mt-1.5 text-xl font-bold text-[#102A43]">{item.title}</h2>
            <p className="mt-2.5 text-sm text-[#62758A] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg transition-colors"
        >
          Start Your Free Trial
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to="/pool-service-report-template"
          className="inline-flex items-center px-6 py-3 text-sm font-semibold text-[#102A43] bg-[#EAF6FE]/90 border border-[#9FD0E8] hover:bg-[#D3EEFC]/75 rounded-lg transition-colors"
        >
          Try Free Report Template
        </Link>
      </div>
    </div>
  );
}

export function PricingPage() {
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">Simple, Transparent Pricing</h1>
          <p className="mt-3 text-base sm:text-lg text-[#62758A]">
            Start with a 14-day free trial. Upgrade only when your active pool count grows. No hidden per-report fees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg">
            {(['monthly', 'annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBilling(cycle)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  billing === cycle ? 'bg-[#102A43] text-white' : 'text-[#62758A] hover:text-[#102A43]'
                }`}
              >
                {cycle === 'monthly' ? 'Monthly' : 'Annual (2 months free)'}
              </button>
            ))}
          </div>

          <select
            aria-label="Display currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="px-3 py-2 text-xs font-semibold bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg text-[#102A43]"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCIES[code].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isFeatured = plan.id === 'solo';
          const priceUsd = billing === 'monthly' ? plan.monthlyUsd : plan.annualUsd;
          return (
            <div
              key={plan.id}
              className={`bg-[#EAF6FE]/90 rounded-xl p-7 flex flex-col justify-between border ${
                isFeatured ? 'border-[#147DCE] shadow-sm' : 'border-[#9FD0E8]'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-xl font-bold text-[#102A43]">{plan.name}</h2>
                  {isFeatured && <span className="text-xs font-semibold text-[#147DCE]">Most popular</span>}
                </div>
                <p className="mt-1 text-xs text-[#62758A]">{plan.audience}</p>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-[JetBrains_Mono] text-3xl font-bold text-[#102A43] tabular-nums">
                    {formatCurrency(priceUsd, currency)}
                  </span>
                  <span className="text-xs text-[#62758A]">
                    {priceUsd === 0 ? 'for 14 days' : billing === 'monthly' ? '/month' : '/year'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#62758A] tabular-nums">Up to {plan.poolLimit} active pools</p>

                <ul className="mt-6 pt-6 border-t border-[#9FD0E8] space-y-3 text-sm text-[#172B4D]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to="/register"
                className={`mt-8 w-full text-center px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                  isFeatured
                    ? 'bg-[#147DCE] hover:bg-[#0F67AC] text-white'
                    : 'bg-[#D3EEFC]/75 hover:bg-[#E8F1F8] text-[#102A43] border border-[#9FD0E8]'
                }`}
              >
                {plan.id === 'trial' ? 'Start Free Trial' : `Start Trial · Upgrade to ${plan.name}`}
              </Link>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-[#62758A]">
        Displayed non-USD prices are indicative conversions from base USD pricing. Live card billing uses Stripe Checkout once Stripe credentials are configured in the server environment.
      </p>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
      <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">About {PRODUCT_NAME}</h1>
      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 space-y-5 text-sm sm:text-base text-[#172B4D] leading-relaxed">
        <p>
          <strong>{PRODUCT_NAME}</strong> was built for independent pool cleaning professionals and small service businesses running 20 to 100 pools.
        </p>
        <p>
          Most field-service platforms try to be everything at once — full accounting packages, complex dispatch engines, and bloated customer CRMs. For a 1–5 technician pool route, that complexity gets in the way of the task customers actually notice: accurate, timely documentation of every visit.
        </p>
        <p>
          Our focus stays narrow by design: clean customer and pool records, fast mobile visit documentation, transparent water reading logs (without inventing missing data or giving automated chemical dosing advice), and polished PDF reports your customers appreciate receiving.
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, company, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not send message.' });
      } else {
        setFeedback({ type: 'ok', text: data.message || 'Message received. Thank you for reaching out.' });
        setName('');
        setEmail('');
        setCompany('');
        setMessage('');
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while sending message. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">Contact {PRODUCT_NAME}</h1>
        <p className="mt-3 text-base text-[#62758A]">
          Questions about service reports, templates, or setting up your team? Send us a note directly.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-7 space-y-5">
        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg text-sm font-medium ${
              feedback.type === 'ok'
                ? 'bg-[#16A36A]/10 text-[#106B46] border border-[#16A36A]/30'
                : 'bg-[#D94848]/10 text-[#A82A2A] border border-[#D94848]/30'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              Your name
            </label>
            <input
              id="contact-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
              placeholder="Alex Morgan"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              Email address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-company" className="block text-xs font-semibold text-[#102A43] mb-1.5">
            Company name (optional)
          </label>
          <input
            id="contact-company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
            placeholder="Your pool service business"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs font-semibold text-[#102A43] mb-1.5">
            Message
          </label>
          <textarea
            id="contact-message"
            required
            rows={5}
            minLength={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
            placeholder="How can we help?"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] disabled:opacity-60 rounded-lg transition-colors"
        >
          {submitting ? 'Sending...' : 'Send message'}
        </button>
      </form>
    </div>
  );
}

export function BlogListPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">Pool Service Blog</h1>
        <p className="mt-3 text-base text-[#62758A]">
          Practical guides on documenting visits, water testing logs, and clear customer communication.
        </p>
      </div>
      <div className="space-y-6">
        {BLOG_ARTICLES.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="block bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] hover:border-[#147DCE] p-7 transition-colors"
          >
            <div className="text-xs text-[#62758A] flex items-center gap-2">
              <span className="font-semibold text-[#147DCE]">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{post.published}</span>
              <span aria-hidden="true">·</span>
              <span>{post.readTime}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#102A43]">{post.title}</h2>
            <p className="mt-2.5 text-sm text-[#62758A] leading-relaxed">{post.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BlogArticlePage({ slug }: { slug: string }) {
  const article = BLOG_ARTICLES.find((a) => a.slug === slug);
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#102A43]">Article not found</h1>
        <Link to="/blog" className="text-sm font-semibold text-[#147DCE]">Back to Blog</Link>
      </div>
    );
  }
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
      <div>
        <Link to="/blog" className="text-xs font-semibold text-[#147DCE] hover:underline">
          ← Back to Blog
        </Link>
        <div className="mt-4 text-xs text-[#62758A] flex items-center gap-2">
          <span>{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{article.published}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readTime}</span>
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
          {article.title}
        </h1>
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 space-y-7">
        {article.sections.map((sec) => (
          <section key={sec.heading} className="space-y-3">
            <h2 className="text-xl font-bold text-[#102A43]">{sec.heading}</h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm sm:text-base text-[#172B4D] leading-relaxed">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
      <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">Privacy Policy</h1>
      <p className="text-xs text-[#62758A]">Effective date: December 2026 · Applies to {PRODUCT_DOMAIN}</p>
      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 space-y-6 text-sm text-[#172B4D] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">1. Information we store</h2>
          <p>
            We store only the information required to operate your watchmypool.com account: your authentication email, business settings, customer and pool records you enter, visit logs, water readings, chemical notes, and photos you choose to upload.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">2. Strict account isolation</h2>
          <p>
            Every customer record, pool, service visit, photo, and report is scoped strictly to your authenticated account ID on the server. Private report sharing links use cryptographic hashed tokens with optional expiration and instant revocation.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">3. Data export and deletion</h2>
          <p>
            You can export your structured account records as JSON or permanently delete your account and associated records directly from Settings at any time.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">4. Regional review notice</h2>
          <p>
            If you serve customers in the European Union, United Kingdom, Australia, or California, ensure your business privacy notices cover the homeowner data you enter into watchmypool.com. This template policy should be reviewed by qualified legal counsel before commercial launch.
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsOfServicePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
      <h1 className="text-4xl font-extrabold tracking-tight text-[#102A43]">Terms of Service</h1>
      <p className="text-xs text-[#62758A]">Effective date: December 2026 · Applies to {PRODUCT_DOMAIN}</p>
      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 space-y-6 text-sm text-[#172B4D] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">1. Service scope</h2>
          <p>
            watchmypool.com provides documentation, record-keeping, and PDF reporting software for pool service professionals. watchmypool.com does not provide chemical dosing prescriptions, automated water safety certifications, or legal compliance guarantees.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">2. Reference ranges & calculations</h2>
          <p>
            Any educational water-chemistry reference notes or pool volume calculations are provided solely as general guidance. Always verify dimensions, water conditions, and product labels using professional judgement and applicable local health regulations.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#102A43]">3. Your responsibilities</h2>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials, ensuring you have permission to store customer contact details, and confirming accuracy before sending service reports to pool owners.
          </p>
        </section>
      </div>
    </div>
  );
}
