import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from './RouterContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { POOL_TYPES, WATER_TYPES } from '../lib/constants.ts';
import type { Customer, Pool } from '../types.ts';

interface PoolHistoryItem {
  id: number;
  visitDate: string;
  technicianName: string;
  visitType: string;
  status: string;
  generalNotes: string;
  reportId: number | null;
  reportRef: string | null;
  readings: {
    ph: string | null;
    freeChlorine: string | null;
    totalAlkalinity: string | null;
    calciumHardness: string | null;
    cyanuricAcid: string | null;
    salt: string | null;
    waterTemp: string | null;
    tempUnit: string;
  } | null;
}

export function PoolsModule() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Pool | null>(null);
  const [detail, setDetail] = useState<{ pool: Pool; history: PoolHistoryItem[] } | null>(null);

  const [form, setForm] = useState({
    customerId: '',
    name: '',
    address: '',
    poolType: 'In-ground',
    volume: '',
    volumeUnit: 'gallons' as 'gallons' | 'litres',
    waterType: 'Chlorine',
    surfaceType: '',
    filtrationType: '',
    approxDepth: '',
    notes: '',
  });

  const load = async (q = '') => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        authFetch(`/api/pools${q ? `?q=${encodeURIComponent(q)}` : ''}`),
        authFetch('/api/customers'),
      ]);
      const pJson = await pRes.json();
      const cJson = await cRes.json();
      if (!pRes.ok) throw new Error(pJson.error || 'Could not load pools.');
      setPools(pJson.pools ?? []);
      setCustomers(cJson.customers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pools.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setError(null);
    setForm({
      customerId: customers[0] ? String(customers[0].id) : '',
      name: '',
      address: '',
      poolType: 'In-ground',
      volume: '',
      volumeUnit: 'gallons',
      waterType: 'Chlorine',
      surfaceType: '',
      filtrationType: '',
      approxDepth: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Pool) => {
    setEditingId(p.id);
    setError(null);
    setForm({
      customerId: String(p.customerId),
      name: p.name,
      address: p.address,
      poolType: p.poolType,
      volume: p.volume ? String(p.volume) : '',
      volumeUnit: p.volumeUnit,
      waterType: p.waterType,
      surfaceType: p.surfaceType,
      filtrationType: p.filtrationType,
      approxDepth: p.approxDepth,
      notes: p.notes,
    });
    setModalOpen(true);
  };

  const openDetail = async (id: number) => {
    try {
      const res = await authFetch(`/api/pools/${id}`);
      const json = await res.json();
      if (res.ok) setDetail(json);
    } catch {
      // ignore
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        customerId: Number(form.customerId),
        name: form.name,
        address: form.address,
        poolType: form.poolType,
        volume: form.volume.trim() ? Number(form.volume) : null,
        volumeUnit: form.volumeUnit,
        waterType: form.waterType,
        surfaceType: form.surfaceType,
        filtrationType: form.filtrationType,
        approxDepth: form.approxDepth,
        notes: form.notes,
      };
      const res = await authFetch(editingId ? `/api/pools/${editingId}` : '/api/pools', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save pool.');
      setModalOpen(false);
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save pool.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Pool) => {
    try {
      const res = await authFetch(`/api/pools/${p.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete pool.');
      setConfirmDelete(null);
      if (detail?.pool.id === p.id) setDetail(null);
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const chartData = (detail?.history ?? [])
    .slice()
    .reverse()
    .filter((h) => h.readings?.ph || h.readings?.freeChlorine)
    .map((h) => ({
      date: h.visitDate.slice(5),
      ph: h.readings?.ph ? Number(h.readings.ph) : null,
      freeCl: h.readings?.freeChlorine ? Number(h.readings.freeChlorine) : null,
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#102A43]">Pools</h1>
          <p className="text-sm text-[#62758A]">Track pool specifications, water type, filtration, and historical readings.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={customers.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] disabled:opacity-50 rounded-lg whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add pool
        </button>
      </div>

      {customers.length === 0 && !loading && (
        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 text-sm text-[#62758A]">
          Add at least one customer first before registering pools.{' '}
          <Link to="/app/customers" className="font-semibold text-[#147DCE] hover:underline">
            Go to Customers
          </Link>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-lg bg-[#D94848]/10 border border-[#D94848]/30 text-sm text-[#A82A2A]">
          {error}
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#62758A] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            load(e.target.value);
          }}
          placeholder="Search pool name, customer, or type..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
        />
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-[#D3EEFC]/75 rounded animate-pulse" />)}
          </div>
        ) : pools.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#62758A]">No pools registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A] bg-[#D3EEFC]/75/60">
                  <th className="py-2.5 px-5 font-medium">Pool name</th>
                  <th className="py-2.5 px-4 font-medium">Customer</th>
                  <th className="py-2.5 px-4 font-medium">Type</th>
                  <th className="py-2.5 px-4 font-medium">Volume</th>
                  <th className="py-2.5 px-4 font-medium">Last visit</th>
                  <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A8D5EC]">
                {pools.map((p) => (
                  <tr key={p.id} className="h-12 hover:bg-[#D3EEFC]/75/60">
                    <td className="px-5">
                      <button type="button" onClick={() => openDetail(p.id)} className="font-semibold text-[#102A43] hover:text-[#147DCE]">
                        {p.name}
                      </button>
                    </td>
                    <td className="px-4 text-[#62758A]">{p.customerName}</td>
                    <td className="px-4 text-xs text-[#62758A]">{p.poolType} · {p.waterType}</td>
                    <td className="px-4 font-[JetBrains_Mono] text-xs text-[#62758A] tabular-nums">
                      {p.volume ? `${p.volume.toLocaleString()} ${p.volumeUnit}` : '—'}
                    </td>
                    <td className="px-4 font-[JetBrains_Mono] text-xs text-[#62758A] tabular-nums">
                      {p.lastVisitDate || '—'}
                    </td>
                    <td className="px-5 text-right whitespace-nowrap">
                      <Link to={`/app/visits/new?customerId=${p.customerId}&poolId=${p.id}`} className="text-xs font-semibold text-[#147DCE] hover:underline mr-3">
                        Record visit
                      </Link>
                      <button type="button" onClick={() => openEdit(p)} aria-label="Edit pool" className="p-1.5 text-[#62758A] hover:text-[#147DCE]">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(p)} aria-label="Delete pool" className="p-1.5 text-[#62758A] hover:text-[#D94848]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pool Detail & History Drawer */}
      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#102A43]/35">
          <div className="w-full max-w-2xl bg-[#EAF6FE]/90 h-full overflow-y-auto p-6 space-y-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#9FD0E8]">
              <div>
                <h2 className="text-xl font-bold text-[#102A43]">{detail.pool.name}</h2>
                <div className="text-xs text-[#62758A] mt-0.5">
                  {detail.pool.customerName} · {detail.pool.poolType} · {detail.pool.waterType}
                  {detail.pool.volume ? ` · ${detail.pool.volume.toLocaleString()} ${detail.pool.volumeUnit}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close detail" className="p-1.5 text-[#62758A]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {chartData.length >= 2 && (
              <div className="bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-[#102A43]">Recorded water readings history</div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1EAF2" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#62758A' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#62758A' }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="ph" name="pH" stroke="#102A43" strokeWidth={2} connectNulls />
                      <Line type="monotone" dataKey="freeCl" name="Free Chlorine (ppm)" stroke="#147DCE" strokeWidth={2} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#102A43]">Service visit history ({detail.history.length})</h3>
                <Link to={`/app/visits/new?customerId=${detail.pool.customerId}&poolId=${detail.pool.id}`} className="text-xs font-semibold text-[#147DCE] hover:underline">
                  + New visit
                </Link>
              </div>
              {detail.history.length === 0 ? (
                <p className="text-xs text-[#62758A]">No visits logged for this pool yet.</p>
              ) : (
                <div className="space-y-3">
                  {detail.history.map((h) => (
                    <div key={h.id} className="border border-[#9FD0E8] rounded-lg p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-[#102A43]">
                          <span className="font-[JetBrains_Mono]">{h.visitDate}</span> · {h.visitType}
                        </div>
                        <Link to={h.reportId ? `/app/reports?visit=${h.id}` : `/app/visits/${h.id}`} className="font-semibold text-[#147DCE] hover:underline">
                          {h.reportRef || 'Open draft'}
                        </Link>
                      </div>
                      {h.readings && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#62758A] font-[JetBrains_Mono]">
                          {h.readings.ph && <span>pH: {h.readings.ph}</span>}
                          {h.readings.freeChlorine && <span>Free Cl: {h.readings.freeChlorine} ppm</span>}
                          {h.readings.totalAlkalinity && <span>Alk: {h.readings.totalAlkalinity} ppm</span>}
                          {h.readings.salt && <span>Salt: {h.readings.salt} ppm</span>}
                        </div>
                      )}
                      {h.generalNotes && <p className="text-[#62758A]">{h.generalNotes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/40">
          <form onSubmit={handleSave} className="w-full max-w-xl bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#102A43]">{editingId ? 'Edit pool' : 'Add pool'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal" className="p-1 text-[#62758A]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {!editingId && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Customer *</label>
                  <select required value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName}{c.businessName ? ` (${c.businessName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Main Backyard Pool" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool address (optional)</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool type</label>
                <select value={form.poolType} onChange={(e) => setForm({ ...form, poolType: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                  {POOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Water type</label>
                <select value={form.waterType} onChange={(e) => setForm({ ...form, waterType: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                  {WATER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Volume (optional)</label>
                <input type="number" min="1" value={form.volume} onChange={(e) => setForm({ ...form, volume: e.target.value })} placeholder="18000" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Volume unit</label>
                <select value={form.volumeUnit} onChange={(e) => setForm({ ...form, volumeUnit: e.target.value as 'gallons' | 'litres' })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                  <option value="gallons">Gallons (US)</option>
                  <option value="litres">Litres</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Surface type</label>
                <input value={form.surfaceType} onChange={(e) => setForm({ ...form, surfaceType: e.target.value })} placeholder="Plaster, pebble, vinyl..." className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Filtration type</label>
                <input value={form.filtrationType} onChange={(e) => setForm({ ...form, filtrationType: e.target.value })} placeholder="Cartridge, sand, DE..." className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Approx. depth</label>
                <input value={form.approxDepth} onChange={(e) => setForm({ ...form, approxDepth: e.target.value })} placeholder="e.g. 3.5 – 6.5 ft" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-semibold border border-[#9FD0E8] rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg disabled:opacity-60">
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add pool'}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/40">
          <div className="w-full max-w-sm bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#102A43]">Delete pool?</h3>
            <p className="text-sm text-[#62758A]">
              Deleting <strong>{confirmDelete.name}</strong> removes all associated visit records and reports. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-4 py-2 text-sm font-semibold border border-[#9FD0E8] rounded-lg">
                Cancel
              </button>
              <button type="button" onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 text-sm font-semibold text-white bg-[#D94848] rounded-lg">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
