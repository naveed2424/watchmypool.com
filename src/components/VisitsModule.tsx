import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useRouter } from './RouterContext.tsx';
import { useAuth } from './AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  CHEMICAL_TYPES,
  CHEMICAL_UNITS,
  STANDARD_TASKS,
  VISIT_TYPES,
  WATER_READING_FIELDS,
} from '../lib/constants.ts';
import { generateServiceReportPdf } from '../lib/pdf.ts';
import type {
  ChemicalRecord,
  Customer,
  Pool,
  ServiceVisitDetail,
  VisitPhoto,
} from '../types.ts';

interface VisitListItem {
  id: number;
  visitDate: string;
  startTime: string;
  visitType: string;
  technicianName: string;
  status: string;
  customerName: string;
  poolName: string;
  reportId: number | null;
  reportRef: string | null;
}

async function compressImageFile(file: File): Promise<{ dataUrl: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const sizeBytes = Math.round((dataUrl.length * 3) / 4);
        resolve({ dataUrl, sizeBytes });
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export function VisitsList() {
  const [visits, setVisits] = useState<VisitListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'completed'>('all');
  const [error, setError] = useState<string | null>(null);

  const load = async (q = query, status = statusFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status !== 'all') params.set('status', status);
      const res = await authFetch(`/api/visits?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load visits.');
      setVisits(json.visits ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load visits.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#102A43]">Service Visits</h1>
          <p className="text-sm text-[#62758A]">Complete mobile-friendly logs of water readings, work performed, and photos.</p>
        </div>
        <Link
          to="/app/visits/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Record pool visit
        </Link>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg bg-[#D94848]/10 border border-[#D94848]/30 text-sm text-[#A82A2A]">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#62758A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              load(e.target.value, statusFilter);
            }}
            placeholder="Search customer, pool, or report ref..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg self-start">
          {(['all', 'completed', 'draft'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                load(query, s);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors ${
                statusFilter === s ? 'bg-[#102A43] text-white' : 'text-[#62758A] hover:text-[#102A43]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-[#D3EEFC]/75 rounded animate-pulse" />)}
          </div>
        ) : visits.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#102A43]">No service visits recorded yet.</p>
            <Link to="/app/visits/new" className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#147DCE] rounded-lg">
              Record your first visit
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A] bg-[#D3EEFC]/75/60">
                  <th className="py-2.5 px-5 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Customer & pool</th>
                  <th className="py-2.5 px-4 font-medium">Visit type</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium">Report ref</th>
                  <th className="py-2.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A8D5EC]">
                {visits.map((v) => (
                  <tr key={v.id} className="h-12 hover:bg-[#D3EEFC]/75/60">
                    <td className="px-5 font-[JetBrains_Mono] text-xs text-[#62758A] tabular-nums">{v.visitDate}</td>
                    <td className="px-4">
                      <div className="font-semibold text-[#102A43]">{v.customerName}</div>
                      <div className="text-xs text-[#62758A]">{v.poolName}</div>
                    </td>
                    <td className="px-4 text-xs text-[#62758A]">{v.visitType}</td>
                    <td className="px-4">
                      <span className={`text-xs font-semibold capitalize ${v.status === 'completed' ? 'text-[#16A36A]' : 'text-[#E5A000]'}`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 font-[JetBrains_Mono] text-xs text-[#62758A]">{v.reportRef || '—'}</td>
                    <td className="px-5 text-right whitespace-nowrap">
                      <Link to={`/app/visits/${v.id}`} className="text-xs font-semibold text-[#147DCE] hover:underline mr-3">
                        Edit
                      </Link>
                      {v.reportId && (
                        <Link to={`/app/reports?visit=${v.id}`} className="text-xs font-semibold text-[#102A43] hover:underline">
                          Report
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function VisitEditor({ visitId }: { visitId?: number }) {
  const { navigate, search } = useRouter();
  const { profile } = useAuth();
  const params = new URLSearchParams(search);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [customerId, setCustomerId] = useState(params.get('customerId') || '');
  const [poolId, setPoolId] = useState(params.get('poolId') || '');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [endTime, setEndTime] = useState('');
  const [technicianName, setTechnicianName] = useState(profile?.fullName || '');
  const [visitType, setVisitType] = useState<string>(VISIT_TYPES[0]);
  const [generalNotes, setGeneralNotes] = useState('');
  const [tempUnit, setTempUnit] = useState<'F' | 'C'>(
    profile?.defaultUnitSystem === 'metric' ? 'C' : 'F',
  );
  const [readings, setReadings] = useState<Record<string, string>>({
    ph: '',
    freeChlorine: '',
    totalChlorine: '',
    combinedChlorine: '',
    totalAlkalinity: '',
    calciumHardness: '',
    cyanuricAcid: '',
    salt: '',
    waterTemp: '',
  });
  const [selectedTasks, setSelectedTasks] = useState<string[]>(['Skimming', 'Water testing']);
  const [customTaskInput, setCustomTaskInput] = useState('');
  const [chemicals, setChemicals] = useState<ChemicalRecord[]>([]);
  const [photos, setPhotos] = useState<VisitPhoto[]>([]);
  const [photoCategory, setPhotoCategory] = useState<'before' | 'after' | 'equipment' | 'problem'>('after');
  const [savedDetail, setSavedDetail] = useState<ServiceVisitDetail | null>(null);

  useEffect(() => {
    Promise.all([
      authFetch('/api/customers').then((r) => r.json()),
      authFetch('/api/pools').then((r) => r.json()),
      visitId ? authFetch(`/api/visits/${visitId}`).then((r) => r.json()) : Promise.resolve(null),
    ])
      .then(([cJson, pJson, vJson]) => {
        const custList: Customer[] = cJson.customers ?? [];
        const poolList: Pool[] = pJson.pools ?? [];
        setCustomers(custList);
        setPools(poolList);

        if (vJson?.visit) {
          const v: ServiceVisitDetail = vJson.visit;
          setSavedDetail(v);
          setCustomerId(String(v.customerId));
          setPoolId(String(v.poolId));
          setVisitDate(v.visitDate);
          setStartTime(v.startTime);
          setEndTime(v.endTime);
          setTechnicianName(v.technicianName);
          setVisitType(v.visitType);
          setGeneralNotes(v.generalNotes);
          if (v.readings) {
            setTempUnit(v.readings.tempUnit === 'C' ? 'C' : 'F');
            setReadings({
              ph: v.readings.ph ?? '',
              freeChlorine: v.readings.freeChlorine ?? '',
              totalChlorine: v.readings.totalChlorine ?? '',
              combinedChlorine: v.readings.combinedChlorine ?? '',
              totalAlkalinity: v.readings.totalAlkalinity ?? '',
              calciumHardness: v.readings.calciumHardness ?? '',
              cyanuricAcid: v.readings.cyanuricAcid ?? '',
              salt: v.readings.salt ?? '',
              waterTemp: v.readings.waterTemp ?? '',
            });
          }
          setSelectedTasks(v.tasks.map((t) => t.taskName));
          setChemicals(v.chemicals);
          setPhotos(v.photos);
        } else {
          if (!customerId && custList.length > 0) setCustomerId(String(custList[0].id));
          if (!poolId && poolList.length > 0) {
            const firstPool = poolList.find((p) => String(p.customerId) === (customerId || String(custList[0]?.id))) || poolList[0];
            if (firstPool) {
              setCustomerId(String(firstPool.customerId));
              setPoolId(String(firstPool.id));
            }
          }
          if (!technicianName && profile?.fullName) {
            setTechnicianName(profile.fullName);
          }
        }
      })
      .catch(() => setMessage({ type: 'err', text: 'Failed to load visit form data.' }))
      .finally(() => setLoading(false));
  }, [visitId]);

  const customerPools = pools.filter((p) => String(p.customerId) === customerId);

  const handleCustomerChange = (newCid: string) => {
    setCustomerId(newCid);
    const match = pools.find((p) => String(p.customerId) === newCid);
    setPoolId(match ? String(match.id) : '');
  };

  const toggleTask = (task: string) => {
    setSelectedTasks((prev) => (prev.includes(task) ? prev.filter((t) => t !== task) : [...prev, task]));
  };

  const addCustomTask = () => {
    const trimmed = customTaskInput.trim();
    if (!trimmed) return;
    if (!selectedTasks.includes(trimmed)) setSelectedTasks((prev) => [...prev, trimmed]);
    setCustomTaskInput('');
  };

  const addChemical = () => {
    setChemicals((prev) => [
      ...prev,
      { productName: '', productType: CHEMICAL_TYPES[0], quantity: '', unit: 'oz', notes: '' },
    ]);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (photos.length + files.length > 8) {
      setMessage({ type: 'err', text: 'Maximum 8 photos per service visit.' });
      return;
    }
    setUploadingPhoto(true);
    setMessage(null);
    try {
      const added: VisitPhoto[] = [];
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error('Only JPEG, PNG, and WebP photos are supported.');
        }
        if (file.size > 12 * 1024 * 1024) {
          throw new Error('Each photo must be under 12 MB before compression.');
        }
        const { dataUrl, sizeBytes } = await compressImageFile(file);
        added.push({
          category: photoCategory,
          caption: '',
          dataUrl,
          mimeType: 'image/jpeg',
          sizeBytes,
        });
      }
      setPhotos((prev) => [...prev, ...added]);
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Photo upload failed.' });
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const saveVisit = async (targetStatus: 'draft' | 'completed', previewAfter = false) => {
    if (!customerId || !poolId) {
      setMessage({ type: 'err', text: 'Please select a customer and a pool first.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        customerId: Number(customerId),
        poolId: Number(poolId),
        visitDate,
        startTime,
        endTime,
        technicianName,
        visitType,
        status: targetStatus,
        generalNotes,
        readings: {
          ...readings,
          tempUnit,
        },
        tasks: selectedTasks.map((taskName) => ({
          taskName,
          isCustom: !(STANDARD_TASKS as readonly string[]).includes(taskName),
        })),
        chemicals: chemicals.filter((c) => c.productName.trim() && String(c.quantity).trim() !== ''),
        photos,
      };
      const targetId = savedDetail?.id ?? visitId;
      const res = await authFetch(targetId ? `/api/visits/${targetId}` : '/api/visits', {
        method: targetId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save visit.');
      const saved: ServiceVisitDetail = json.visit;
      setSavedDetail(saved);

      if (previewAfter) {
        generateServiceReportPdf(saved, profile, { download: true });
        navigate(`/app/reports?visit=${saved.id}`);
        return;
      }

      setMessage({
        type: 'ok',
        text:
          targetStatus === 'completed'
            ? `Visit completed and report ${saved.report?.reportRef || ''} is ready.`
            : 'Draft saved safely.',
      });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] animate-pulse" />;
  }

  if (customers.length === 0 || pools.length === 0) {
    return (
      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-10 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#102A43]">Add a customer and pool first</h1>
        <p className="text-sm text-[#62758A]">Every service visit links directly to a customer and one of their registered pools.</p>
        <div className="flex justify-center gap-3">
          <Link to="/app/customers" className="px-4 py-2 text-sm font-semibold text-white bg-[#147DCE] rounded-lg">
            Add customer
          </Link>
          <Link to="/app/pools" className="px-4 py-2 text-sm font-semibold text-[#102A43] border border-[#9FD0E8] rounded-lg">
            Add pool
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/app/visits" className="text-xs font-semibold text-[#147DCE] hover:underline">
            ← Back to Service Visits
          </Link>
          <h1 className="text-2xl font-extrabold text-[#102A43] mt-1">
            {visitId ? 'Edit Service Visit' : 'Record Pool Service Visit'}
          </h1>
        </div>
        {savedDetail?.report && (
          <span className="font-[JetBrains_Mono] text-xs font-semibold text-[#147DCE]">
            {savedDetail.report.reportRef}
          </span>
        )}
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

      {/* Step 1: Customer & Pool */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#102A43]">1. Customer & pool</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Customer *</label>
            <select value={customerId} onChange={(e) => handleCustomerChange(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool *</label>
            <select value={poolId} onChange={(e) => setPoolId(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
              {customerPools.length === 0 && <option value="">No pools for this customer</option>}
              {customerPools.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.waterType})</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Step 2: Visit Information */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#102A43]">2. Visit information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Visit date</label>
            <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Start time</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">End time (optional)</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Technician name</label>
            <input value={technicianName} onChange={(e) => setTechnicianName(e.target.value)} placeholder="Who serviced this pool" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Visit type</label>
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
              {VISIT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* Step 3: Water Readings */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#102A43]">3. Water test readings (optional)</h2>
            <p className="text-xs text-[#62758A]">Leave any untested field blank — blank readings are omitted from customer PDF reports.</p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg text-xs">
            {(['F', 'C'] as const).map((u) => (
              <button key={u} type="button" onClick={() => setTempUnit(u)} className={`px-2.5 py-1 rounded font-semibold ${tempUnit === u ? 'bg-[#102A43] text-white' : 'text-[#62758A]'}`}>
                °{u}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {WATER_READING_FIELDS.map((field) => {
            const unitLabel = field.unit === 'temp' ? `°${tempUnit}` : field.unit;
            return (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {field.label}{unitLabel ? ` (${unitLabel})` : ''}
                </label>
                <input
                  type="number"
                  step="any"
                  value={readings[field.key] ?? ''}
                  onChange={(e) => setReadings((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]"
                />
                <div className="mt-1 text-[10px] text-[#62758A] leading-tight">{field.refRange}</div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-[#62758A] pt-2 border-t border-[#9FD0E8]">
          Educational reference ranges above are general context only and do not classify water as safe or unsafe. Always apply professional judgement.
        </p>
      </section>

      {/* Step 4: Tasks Completed */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#102A43]">4. Tasks completed</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Array.from(new Set([...STANDARD_TASKS, ...selectedTasks])).map((task) => {
            const checked = selectedTasks.includes(task);
            return (
              <button
                key={task}
                type="button"
                onClick={() => toggleTask(task)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-left text-sm transition-colors ${
                  checked
                    ? 'border-[#147DCE] bg-[#147DCE]/5 text-[#102A43] font-medium'
                    : 'border-[#9FD0E8] text-[#62758A] hover:border-[#CBD7E4]'
                }`}
              >
                <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${checked ? 'bg-[#147DCE] border-[#147DCE] text-white' : 'border-[#CBD7E4]'}`}>
                  {checked && <Check className="w-3 h-3" />}
                </span>
                <span>{task}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            value={customTaskInput}
            onChange={(e) => setCustomTaskInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomTask();
              }
            }}
            placeholder="Add a custom task..."
            className="flex-1 px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg"
          />
          <button type="button" onClick={addCustomTask} className="px-4 py-2 text-xs font-semibold text-[#102A43] bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg hover:bg-[#E8F1F8]">
            Add task
          </button>
        </div>
      </section>

      {/* Step 5: Chemicals Recorded */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#102A43]">5. Chemicals recorded</h2>
            <p className="text-xs text-[#62758A]">Document what you applied during this visit.</p>
          </div>
          <button type="button" onClick={addChemical} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#147DCE] bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg">
            <Plus className="w-3.5 h-3.5" />
            Add chemical
          </button>
        </div>

        {chemicals.length === 0 ? (
          <p className="text-xs text-[#62758A]">No chemical additions recorded for this visit.</p>
        ) : (
          <div className="space-y-3">
            {chemicals.map((chem, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pb-3 border-b border-[#9FD0E8] last:border-b-0">
                <input
                  value={chem.productName}
                  onChange={(e) => setChemicals((prev) => prev.map((c, i) => (i === idx ? { ...c, productName: e.target.value } : c)))}
                  placeholder="Product name"
                  className="sm:col-span-3 px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg"
                />
                <select
                  value={chem.productType}
                  onChange={(e) => setChemicals((prev) => prev.map((c, i) => (i === idx ? { ...c, productType: e.target.value } : c)))}
                  className="sm:col-span-3 px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90"
                >
                  {CHEMICAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <input
                  type="number"
                  step="any"
                  value={chem.quantity}
                  onChange={(e) => setChemicals((prev) => prev.map((c, i) => (i === idx ? { ...c, quantity: e.target.value } : c)))}
                  placeholder="Qty"
                  className="sm:col-span-2 px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]"
                />
                <select
                  value={chem.unit}
                  onChange={(e) => setChemicals((prev) => prev.map((c, i) => (i === idx ? { ...c, unit: e.target.value } : c)))}
                  className="sm:col-span-2 px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90"
                >
                  {CHEMICAL_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => setChemicals((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove chemical"
                  className="sm:col-span-2 flex justify-end p-1.5 text-[#62758A] hover:text-[#D94848]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 6: Photos */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#102A43]">6. Photos ({photos.length}/8)</h2>
            <p className="text-xs text-[#62758A]">Images are automatically resized and compressed for fast uploads and crisp PDFs.</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={photoCategory} onChange={(e) => setPhotoCategory(e.target.value as VisitPhoto['category'])} className="px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90 capitalize">
              <option value="before">Before</option>
              <option value="after">After</option>
              <option value="equipment">Equipment</option>
              <option value="problem">Problem</option>
            </select>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#102A43] hover:bg-[#147DCE] rounded-lg cursor-pointer transition-colors">
              <Camera className="w-4 h-4" />
              <span>{uploadingPhoto ? 'Compressing...' : 'Upload photos'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoUpload} className="sr-only" disabled={uploadingPhoto} />
            </label>
          </div>
        </div>

        {photos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {photos.map((p, idx) => (
              <div key={idx} className="relative rounded-lg overflow-hidden border border-[#9FD0E8] bg-[#D3EEFC]/75">
                <img src={p.dataUrl} alt={p.caption || p.category} className="w-full h-36 object-cover" referrerPolicy="no-referrer" />
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 p-1 bg-[#EAF7FF]/95 rounded-full text-[#102A43] hover:text-[#D94848]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="p-2 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#147DCE]">{p.category}</div>
                  <input
                    value={p.caption}
                    onChange={(e) => setPhotos((prev) => prev.map((ph, i) => (i === idx ? { ...ph, caption: e.target.value } : ph)))}
                    placeholder="Caption (optional)"
                    className="w-full text-xs px-2 py-1 border border-[#9FD0E8] rounded bg-[#EAF6FE]/90"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 7: Notes */}
      <section className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-bold text-[#102A43]">7. Technician notes & follow-up</h2>
        <textarea
          rows={4}
          value={generalNotes}
          onChange={(e) => setGeneralNotes(e.target.value)}
          placeholder="Observed issues, equipment notes, work completed, recommendations, or items requiring follow-up..."
          className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg"
        />
      </section>

      {/* Step 8: Action bar */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => saveVisit('draft', false)}
          className="px-5 py-2.5 text-sm font-semibold text-[#102A43] bg-[#EAF6FE]/90 border border-[#9FD0E8] hover:bg-[#D3EEFC]/75 rounded-lg disabled:opacity-60"
        >
          Save as draft
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => saveVisit('completed', false)}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#102A43] hover:bg-[#173B5E] rounded-lg disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Complete visit'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => saveVisit('completed', true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg disabled:opacity-60"
        >
          <FileText className="w-4 h-4" />
          Complete & download PDF
        </button>
      </div>
    </div>
  );
}
