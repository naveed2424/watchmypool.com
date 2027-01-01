import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Link } from './RouterContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import type { Customer, Pool } from '../types.ts';

interface CustomerFormState {
  firstName: string;
  lastName: string;
  businessName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  notes: string;
}

const EMPTY_FORM: CustomerFormState = {
  firstName: '',
  lastName: '',
  businessName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: 'United States',
  notes: '',
};

export function CustomersModule() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null);
  const [detail, setDetail] = useState<{
    customer: Customer;
    pools: Pool[];
    visits: Array<{ id: number; visitDate: string; visitType: string; status: string; poolName: string; reportId: number | null }>;
  } | null>(null);

  const load = async (q = '') => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load customers.');
      setCustomers(json.customers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditingId(c.id);
    setForm({
      firstName: c.firstName,
      lastName: c.lastName,
      businessName: c.businessName,
      email: c.email,
      phone: c.phone,
      address: c.address,
      city: c.city,
      country: c.country,
      notes: c.notes,
    });
    setModalOpen(true);
  };

  const openDetail = async (id: number) => {
    try {
      const res = await authFetch(`/api/customers/${id}`);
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
      const res = await authFetch(editingId ? `/api/customers/${editingId}` : '/api/customers', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save customer.');
      setModalOpen(false);
      await load(query);
      if (detail && editingId === detail.customer.id) {
        await openDetail(editingId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer: Customer) => {
    try {
      const res = await authFetch(`/api/customers/${customer.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete customer.');
      setConfirmDelete(null);
      if (detail?.customer.id === customer.id) setDetail(null);
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#102A43]">Customers</h1>
          <p className="text-sm text-[#62758A]">Manage homeowners, businesses, contact details, and linked pools.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add customer
        </button>
      </div>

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
          placeholder="Search name, email, city, or ID..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
        />
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-[#D3EEFC]/75 rounded animate-pulse" />)}
          </div>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#102A43]">No customers found.</p>
            <p className="text-xs text-[#62758A]">Add your first customer to start registering pools and logging visits.</p>
            <button type="button" onClick={openCreate} className="px-4 py-2 text-xs font-semibold text-white bg-[#147DCE] rounded-lg">
              Add customer
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A] bg-[#D3EEFC]/75/60">
                  <th className="py-2.5 px-5 font-medium">ID</th>
                  <th className="py-2.5 px-4 font-medium">Customer</th>
                  <th className="py-2.5 px-4 font-medium">Contact</th>
                  <th className="py-2.5 px-4 font-medium">City</th>
                  <th className="py-2.5 px-4 font-medium text-right">Pools</th>
                  <th className="py-2.5 px-4 font-medium text-right">Visits</th>
                  <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A8D5EC]">
                {customers.map((c) => (
                  <tr key={c.id} className="h-12 hover:bg-[#D3EEFC]/75/60">
                    <td className="px-5 font-[JetBrains_Mono] text-xs text-[#62758A]">{c.customerCode}</td>
                    <td className="px-4">
                      <button type="button" onClick={() => openDetail(c.id)} className="font-semibold text-[#102A43] hover:text-[#147DCE] text-left">
                        {c.firstName} {c.lastName}
                      </button>
                      {c.businessName && <div className="text-xs text-[#62758A]">{c.businessName}</div>}
                    </td>
                    <td className="px-4 text-xs text-[#62758A]">
                      <div>{c.email || '—'}</div>
                      <div>{c.phone}</div>
                    </td>
                    <td className="px-4 text-xs text-[#62758A]">{c.city || '—'}</td>
                    <td className="px-4 text-right font-[JetBrains_Mono] text-xs tabular-nums">{c.poolCount ?? 0}</td>
                    <td className="px-4 text-right font-[JetBrains_Mono] text-xs tabular-nums">{c.visitCount ?? 0}</td>
                    <td className="px-5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openEdit(c)} aria-label="Edit customer" className="p-1.5 text-[#62758A] hover:text-[#147DCE]">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(c)} aria-label="Delete customer" className="p-1.5 text-[#62758A] hover:text-[#D94848]">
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

      {/* Customer Detail Drawer */}
      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#102A43]/35">
          <div className="w-full max-w-lg bg-[#EAF6FE]/90 h-full overflow-y-auto p-6 space-y-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#9FD0E8]">
              <div>
                <div className="font-[JetBrains_Mono] text-xs text-[#62758A]">{detail.customer.customerCode}</div>
                <h2 className="text-xl font-bold text-[#102A43]">
                  {detail.customer.firstName} {detail.customer.lastName}
                </h2>
                {detail.customer.businessName && <div className="text-xs text-[#62758A]">{detail.customer.businessName}</div>}
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close detail" className="p-1.5 text-[#62758A] hover:text-[#102A43]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1.5 text-[#172B4D]">
              <div><span className="text-[#62758A]">Email:</span> {detail.customer.email || '—'}</div>
              <div><span className="text-[#62758A]">Phone:</span> {detail.customer.phone || '—'}</div>
              <div><span className="text-[#62758A]">Address:</span> {[detail.customer.address, detail.customer.city, detail.customer.country].filter(Boolean).join(', ') || '—'}</div>
              {detail.customer.notes && <div className="pt-2 text-xs text-[#62758A] bg-[#D3EEFC]/75 p-3 rounded-lg">{detail.customer.notes}</div>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#102A43]">Pools ({detail.pools.length})</h3>
                <Link to={`/app/pools?customer=${detail.customer.id}`} className="text-xs font-semibold text-[#147DCE] hover:underline">
                  Manage pools
                </Link>
              </div>
              {detail.pools.length === 0 ? (
                <p className="text-xs text-[#62758A]">No pools registered for this customer yet.</p>
              ) : (
                <ul className="divide-y divide-[#A8D5EC] border border-[#9FD0E8] rounded-lg">
                  {detail.pools.map((p) => (
                    <li key={p.id} className="px-4 py-3 text-sm flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-[#102A43]">{p.name}</div>
                        <div className="text-xs text-[#62758A]">{p.poolType} · {p.waterType}</div>
                      </div>
                      <Link to={`/app/visits/new?customerId=${detail.customer.id}&poolId=${p.id}`} className="text-xs font-semibold text-[#147DCE] hover:underline">
                        Record visit
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#102A43] mb-2">Service history ({detail.visits.length})</h3>
              {detail.visits.length === 0 ? (
                <p className="text-xs text-[#62758A]">No visits logged yet.</p>
              ) : (
                <ul className="divide-y divide-[#A8D5EC] border border-[#9FD0E8] rounded-lg">
                  {detail.visits.map((v) => (
                    <li key={v.id} className="px-4 py-2.5 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-[#102A43]">{v.poolName} · {v.visitType}</div>
                        <div className="text-[#62758A] font-[JetBrains_Mono]">{v.visitDate}</div>
                      </div>
                      <Link to={v.reportId ? `/app/reports?visit=${v.id}` : `/app/visits/${v.id}`} className="font-semibold text-[#147DCE] hover:underline">
                        {v.reportId ? 'Report' : 'Draft'}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/40">
          <form onSubmit={handleSave} className="w-full max-w-xl bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#102A43]">{editingId ? 'Edit customer' : 'Add customer'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal" className="p-1 text-[#62758A]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">First name *</label>
                <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Last name *</label>
                <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Business name (optional)</label>
                <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Address</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Country</label>
                <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Notes (gate code, dog, access)</label>
                <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-[#102A43] border border-[#9FD0E8] rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg disabled:opacity-60">
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/40">
          <div className="w-full max-w-sm bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#102A43]">Delete customer?</h3>
            <p className="text-sm text-[#62758A]">
              Deleting <strong>{confirmDelete.firstName} {confirmDelete.lastName}</strong> also removes their associated pools, visits, and reports. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-4 py-2 text-sm font-semibold border border-[#9FD0E8] rounded-lg">
                Cancel
              </button>
              <button type="button" onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 text-sm font-semibold text-white bg-[#D94848] hover:bg-[#B83838] rounded-lg">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
