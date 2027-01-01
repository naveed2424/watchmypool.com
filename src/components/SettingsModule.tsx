import { useState, type FormEvent } from 'react';
import { Check, Download, Trash2 } from 'lucide-react';
import { useAuth } from './AuthContext.tsx';
import { useRouter } from './RouterContext.tsx';
import { authFetch, deleteCurrentAuthUser } from '../lib/firebase.ts';
import { CURRENCIES, PLANS, formatCurrency, type CurrencyCode } from '../lib/constants.ts';

export function SettingsModule({ initialTab = 'profile' }: { initialTab?: 'profile' | 'subscription' }) {
  const { profile, subscription, stripeConfigured, refreshAccount, signOutUser } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<'profile' | 'subscription'>(initialTab);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [billingMessage, setBillingMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: profile?.fullName || '',
    timezone: profile?.timezone || 'America/New_York',
    companyName: profile?.companyName || '',
    businessAddress: profile?.businessAddress || '',
    businessPhone: profile?.businessPhone || '',
    businessEmail: profile?.businessEmail || '',
    website: profile?.website || '',
    reportFooterText: profile?.reportFooterText || 'Thank you for trusting us with your pool care.',
    defaultUnitSystem: profile?.defaultUnitSystem || 'imperial',
    defaultCurrency: (profile?.defaultCurrency || 'USD') as CurrencyCode,
  });

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not update settings.');
      await refreshAccount();
      setMessage({ type: 'ok', text: 'Settings saved successfully.' });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    const res = await authFetch('/api/export');
    if (!res.ok) {
      setMessage({ type: 'err', text: 'Export failed. Please try again.' });
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'watchmypool-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await authFetch('/api/me', { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete server data.');
      try {
        await deleteCurrentAuthUser();
      } catch {
        // Requires recent login; still sign out locally after deleting DB records
      }
      await signOutUser();
      navigate('/');
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Deletion failed.' });
      setConfirmDelete(false);
    }
  };

  const handleCheckout = async (planId: 'solo' | 'pro') => {
    setBillingMessage(null);
    const res = await authFetch('/api/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: planId, billingCycle }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBillingMessage(json.error || 'Stripe checkout is not configured yet.');
    }
  };

  const currency = form.defaultCurrency || 'USD';

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#102A43]">
            {tab === 'subscription' ? 'Subscription & Billing' : 'Account & Business Settings'}
          </h1>
          <p className="text-sm text-[#62758A]">Configure report branding, default units, currency, privacy exports, and plan limits.</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${tab === 'profile' ? 'bg-[#102A43] text-white' : 'text-[#62758A]'}`}
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => setTab('subscription')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${tab === 'subscription' ? 'bg-[#102A43] text-white' : 'text-[#62758A]'}`}
          >
            Subscription
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-3 rounded-lg text-sm font-medium ${
            message.type === 'ok'
              ? 'bg-[#16A36A]/10 text-[#106B46] border border-[#16A36A]/30'
              : 'bg-[#D94848]/10 text-[#A82A2A] border border-[#D94848]/30'
          }`}
        >
          {message.text}
        </div>
      )}

      {tab === 'profile' ? (
        <div className="space-y-6">
          <form onSubmit={handleSave} className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-6">
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#102A43]">Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Full name</label>
                  <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Timezone</label>
                  <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#9FD0E8] space-y-4">
              <h2 className="text-base font-bold text-[#102A43]">Business branding (appears on PDF reports)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Company name</label>
                  <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Your Pool Service Co." className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Business phone</label>
                  <input value={form.businessPhone} onChange={(e) => setForm({ ...form, businessPhone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Business email</label>
                  <input type="email" value={form.businessEmail} onChange={(e) => setForm({ ...form, businessEmail: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Website</label>
                  <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Business address</label>
                  <input value={form.businessAddress} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">PDF report footer text</label>
                  <input value={form.reportFooterText} onChange={(e) => setForm({ ...form, reportFooterText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Default measurement units</label>
                  <select value={form.defaultUnitSystem} onChange={(e) => setForm({ ...form, defaultUnitSystem: e.target.value as 'imperial' | 'metric' })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                    <option value="imperial">Imperial (Gallons, °F)</option>
                    <option value="metric">Metric (Litres, °C)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Preferred currency</label>
                  <select value={form.defaultCurrency} onChange={(e) => setForm({ ...form, defaultCurrency: e.target.value as CurrencyCode })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                      <option key={c} value={c}>{CURRENCIES[c].label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={saving} className="px-6 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg disabled:opacity-60">
                {saving ? 'Saving...' : 'Save settings'}
              </button>
            </div>
          </form>

          <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102A43]">Privacy, data export & account deletion</h2>
            <p className="text-xs text-[#62758A]">Download a JSON copy of your customers, pools, visits, and report metadata, or permanently delete your account data.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#102A43] border border-[#9FD0E8] hover:bg-[#D3EEFC]/75 rounded-lg">
                <Download className="w-4 h-4" />
                Export account data (JSON)
              </button>
              <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#D94848] border border-[#D94848]/30 hover:bg-[#D94848]/10 rounded-lg">
                <Trash2 className="w-4 h-4" />
                Delete account
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#62758A]">Current plan</div>
              <div className="text-xl font-bold text-[#102A43] capitalize mt-0.5">
                {subscription?.plan || 'trial'} · {subscription?.status || 'trialing'}
              </div>
              <div className="text-xs text-[#62758A] mt-1 tabular-nums">
                Limit: up to {subscription?.poolLimit ?? 5} active pools
                {subscription?.trialEndsAt && subscription.plan === 'trial'
                  ? ` · Trial ends ${new Date(subscription.trialEndsAt).toLocaleDateString()}`
                  : ''}
              </div>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg">
              {(['monthly', 'annual'] as const).map((cycle) => (
                <button key={cycle} type="button" onClick={() => setBillingCycle(cycle)} className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${billingCycle === cycle ? 'bg-[#102A43] text-white' : 'text-[#62758A]'}`}>
                  {cycle}
                </button>
              ))}
            </div>
          </div>

          {!stripeConfigured && (
            <div className="bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-xl p-4 text-xs text-[#62758A]">
              Live card checkout requires <code className="font-[JetBrains_Mono]">STRIPE_SECRET_KEY</code>, <code className="font-[JetBrains_Mono]">STRIPE_WEBHOOK_SECRET</code>, and Stripe price IDs in the server environment. Backend pool limits are already enforced on the server.
            </div>
          )}

          {billingMessage && (
            <div className="bg-[#E5A000]/10 border border-[#E5A000]/30 rounded-xl p-4 text-xs font-medium text-[#7A5500]">
              {billingMessage}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PLANS.map((plan) => {
              const isCurrent = (subscription?.plan || 'trial') === plan.id;
              const priceUsd = billingCycle === 'monthly' ? plan.monthlyUsd : plan.annualUsd;
              return (
                <div key={plan.id} className={`bg-[#EAF6FE]/90 rounded-xl p-6 border ${isCurrent ? 'border-[#147DCE]' : 'border-[#9FD0E8]'} flex flex-col justify-between`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#102A43]">{plan.name}</h3>
                      {isCurrent && <span className="text-xs font-semibold text-[#147DCE]">Current</span>}
                    </div>
                    <div className="mt-3 font-[JetBrains_Mono] text-2xl font-bold text-[#102A43] tabular-nums">
                      {formatCurrency(priceUsd, currency)}
                      <span className="text-xs font-sans font-normal text-[#62758A]">
                        {priceUsd === 0 ? ' / 14 days' : billingCycle === 'monthly' ? ' / mo' : ' / yr'}
                      </span>
                    </div>
                    <ul className="mt-4 pt-4 border-t border-[#9FD0E8] space-y-2 text-xs text-[#172B4D]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#16A36A] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {plan.id !== 'trial' && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleCheckout(plan.id)}
                      className="mt-5 w-full py-2 text-xs font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg"
                    >
                      Upgrade to {plan.name}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/40">
          <div className="w-full max-w-sm bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#102A43]">Permanently delete account?</h3>
            <p className="text-sm text-[#62758A]">
              This permanently removes your profile, customers, pools, service visits, photos, and reports. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setConfirmDelete(false)} className="px-4 py-2 text-sm font-semibold border border-[#9FD0E8] rounded-lg">
                Cancel
              </button>
              <button type="button" onClick={handleDeleteAccount} className="px-4 py-2 text-sm font-semibold text-white bg-[#D94848] rounded-lg">
                Delete forever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
