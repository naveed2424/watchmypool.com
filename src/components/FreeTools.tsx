import { useState } from 'react';
import { ArrowRight, Download, Plus, Printer, Trash2 } from 'lucide-react';
import { Link } from './RouterContext.tsx';
import { STANDARD_TASKS } from '../lib/constants.ts';
import { generateServiceReportPdf } from '../lib/pdf.ts';

function downloadCsv(filename: string, rows: string[][]) {
  const escaped = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([escaped], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function ToolCta() {
  return (
    <div className="bg-[#102A43] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
      <div>
        <h2 className="text-lg font-bold text-white">Save every customer pool and send reports in under 60 seconds</h2>
        <p className="text-sm text-white/75 mt-1">
          watchmypool.com saves your history, compresses service photos, and creates revocable customer links automatically.
        </p>
      </div>
      <Link
        to="/register"
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#35B6E8] rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        Start free trial
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TOOL 1: Pool Service Report Template                                */
/* ------------------------------------------------------------------ */

export function ReportTemplateTool() {
  const [companyName, setCompanyName] = useState('Your Pool Service Co.');
  const [customerName, setCustomerName] = useState('');
  const [poolName, setPoolName] = useState('Main Swimming Pool');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ph, setPh] = useState('');
  const [freeChlorine, setFreeChlorine] = useState('');
  const [totalAlkalinity, setTotalAlkalinity] = useState('');
  const [salt, setSalt] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedTasks, setSelectedTasks] = useState<string[]>([
    'Skimming',
    'Emptying skimmer baskets',
    'Water testing',
  ]);

  const toggleTask = (t: string) => {
    setSelectedTasks((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const handleDownloadPdf = () => {
    generateServiceReportPdf(
      {
        id: 0,
        customerId: 0,
        poolId: 0,
        customerName: customerName || 'Customer Name',
        customerEmail: '',
        customerPhone: '',
        customerAddress: '',
        poolName: poolName || 'Swimming Pool',
        poolAddress: '',
        poolType: 'In-ground',
        waterType: 'Chlorine',
        visitDate,
        startTime: '',
        endTime: '',
        technicianName: '',
        visitType: 'Routine maintenance',
        status: 'completed',
        generalNotes: notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        readings: {
          ph: ph || null,
          freeChlorine: freeChlorine || null,
          totalChlorine: null,
          combinedChlorine: null,
          totalAlkalinity: totalAlkalinity || null,
          calciumHardness: null,
          cyanuricAcid: null,
          salt: salt || null,
          waterTemp: null,
          tempUnit: 'F',
        },
        tasks: selectedTasks.map((taskName) => ({ taskName, isCustom: false })),
        chemicals: [],
        photos: [],
        report: {
          id: 0,
          visitId: 0,
          reportRef: `TEMPLATE-${visitDate}`,
          generatedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          lastEmailedTo: null,
          lastEmailedAt: null,
        },
      },
      { companyName },
      { download: true, filename: `pool-service-report-${visitDate}.pdf` },
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="no-print">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">
          Free Pool Service Report Template
        </h1>
        <p className="mt-2 text-base text-[#62758A] max-w-2xl">
          Fill in your visit details below and download a clean PDF report immediately — no account needed. Blank readings are omitted automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-5 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Business name</label>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Visit date</label>
              <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Customer name</label>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Jordan Lee" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool name</label>
              <input value={poolName} onChange={(e) => setPoolName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#62758A] mb-1">pH</label>
              <input value={ph} onChange={(e) => setPh(e.target.value)} placeholder="7.4" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
            <div>
              <label className="block text-xs text-[#62758A] mb-1">Free Cl (ppm)</label>
              <input value={freeChlorine} onChange={(e) => setFreeChlorine(e.target.value)} placeholder="2.5" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
            <div>
              <label className="block text-xs text-[#62758A] mb-1">Alk (ppm)</label>
              <input value={totalAlkalinity} onChange={(e) => setTotalAlkalinity(e.target.value)} placeholder="100" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
            <div>
              <label className="block text-xs text-[#62758A] mb-1">Salt (ppm)</label>
              <input value={salt} onChange={(e) => setSalt(e.target.value)} placeholder="3200" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#102A43] mb-2">Tasks completed</div>
            <div className="grid grid-cols-2 gap-2">
              {STANDARD_TASKS.map((t) => (
                <label key={t} className="flex items-center gap-2 text-xs text-[#172B4D] cursor-pointer">
                  <input type="checkbox" checked={selectedTasks.includes(t)} onChange={() => toggleTask(t)} className="rounded border-[#CBD7E4]" />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Notes</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations, filter pressure, follow-ups..." className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#102A43] border border-[#9FD0E8] hover:bg-[#D3EEFC]/75 rounded-lg"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>

        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden shadow-sm">
          <div className="bg-[#102A43] text-white px-6 py-5 flex justify-between items-center gap-4">
            <div>
              <div className="font-[Manrope] font-bold text-lg">{companyName || 'watchmypool.com'}</div>
              <div className="text-xs text-white/70">Pool Service Report</div>
            </div>
            <div className="text-right font-[JetBrains_Mono] text-xs text-[#35B6E8] tabular-nums">{visitDate}</div>
          </div>
          <div className="p-6 space-y-5 text-sm">
            <div className="pb-4 border-b border-[#9FD0E8]">
              <div className="text-xs text-[#62758A]">Customer</div>
              <div className="font-bold text-[#102A43]">{customerName || 'Customer Name'}</div>
              <div className="text-xs text-[#62758A]">{poolName || 'Main Swimming Pool'}</div>
            </div>

            {(ph || freeChlorine || totalAlkalinity || salt) && (
              <div>
                <div className="text-xs font-semibold text-[#102A43] mb-2">Water readings</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ph && <div className="bg-[#D3EEFC]/75 p-2.5 rounded-lg border border-[#9FD0E8]"><div className="text-[11px] text-[#62758A]">pH</div><div className="font-[JetBrains_Mono] font-semibold tabular-nums">{ph}</div></div>}
                  {freeChlorine && <div className="bg-[#D3EEFC]/75 p-2.5 rounded-lg border border-[#9FD0E8]"><div className="text-[11px] text-[#62758A]">Free Cl</div><div className="font-[JetBrains_Mono] font-semibold tabular-nums">{freeChlorine} ppm</div></div>}
                  {totalAlkalinity && <div className="bg-[#D3EEFC]/75 p-2.5 rounded-lg border border-[#9FD0E8]"><div className="text-[11px] text-[#62758A]">Alkalinity</div><div className="font-[JetBrains_Mono] font-semibold tabular-nums">{totalAlkalinity} ppm</div></div>}
                  {salt && <div className="bg-[#D3EEFC]/75 p-2.5 rounded-lg border border-[#9FD0E8]"><div className="text-[11px] text-[#62758A]">Salt</div><div className="font-[JetBrains_Mono] font-semibold tabular-nums">{salt} ppm</div></div>}
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-[#102A43] mb-2">Completed tasks</div>
              {selectedTasks.length ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#172B4D]">
                  {selectedTasks.map((t) => (
                    <li key={t}>✓ {t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#62758A]">No tasks selected.</p>
              )}
            </div>

            {notes && (
              <div>
                <div className="text-xs font-semibold text-[#102A43] mb-1">Notes</div>
                <p className="text-xs text-[#62758A] leading-relaxed whitespace-pre-wrap">{notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <ToolCta />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TOOL 2: Pool Maintenance Log                                        */
/* ------------------------------------------------------------------ */

export function MaintenanceLogTool() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');
  const [poolLabel, setPoolLabel] = useState('');

  const keyFor = (task: string, day: string) => `${task}::${day}`;
  const toggle = (task: string, day: string) => {
    const k = keyFor(task, day);
    setChecks((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleExportCsv = () => {
    const header = ['Task', ...days];
    const body = STANDARD_TASKS.map((task) => [task, ...days.map((d) => (checks[keyFor(task, d)] ? 'Done' : ''))]);
    downloadCsv('pool-maintenance-log.csv', [header, ...body]);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">Pool Maintenance Log</h1>
          <p className="mt-2 text-base text-[#62758A]">Interactive weekly checklist you can print or export as CSV.</p>
        </div>
        <div className="flex gap-2.5">
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#102A43] bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg hover:bg-[#D3EEFC]/75">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#147DCE] rounded-lg hover:bg-[#0F67AC]">
            <Printer className="w-4 h-4" />
            Print log
          </button>
        </div>
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-5">
        <div className="max-w-sm">
          <label className="block text-xs font-semibold text-[#102A43] mb-1">Pool name / address</label>
          <input value={poolLabel} onChange={(e) => setPoolLabel(e.target.value)} placeholder="e.g. Oak Street Backyard Pool" className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A]">
                <th className="pb-2.5 pr-4 font-semibold text-[#102A43]">Maintenance task</th>
                {days.map((d) => (
                  <th key={d} className="pb-2.5 px-2 text-center font-medium">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A8D5EC]">
              {STANDARD_TASKS.map((task) => (
                <tr key={task} className="h-11">
                  <td className="pr-4 font-medium text-[#172B4D]">{task}</td>
                  {days.map((d) => (
                    <td key={d} className="text-center px-2">
                      <input
                        type="checkbox"
                        aria-label={`${task} on ${d}`}
                        checked={Boolean(checks[keyFor(task, d)])}
                        onChange={() => toggle(task, d)}
                        className="w-4 h-4 accent-[#147DCE] cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">Weekly notes</label>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations, filter pressure, follow-ups..." className="w-full px-3 py-2 text-sm border border-[#9FD0E8] rounded-lg" />
        </div>
      </div>

      <ToolCta />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TOOL 3: Pool Water Testing Log                                      */
/* ------------------------------------------------------------------ */

interface LogEntry {
  id: string;
  date: string;
  ph: string;
  freeCl: string;
  alk: string;
  calcium: string;
  cya: string;
  salt: string;
  note: string;
}

export function WaterTestingLogTool() {
  const [entries, setEntries] = useState<LogEntry[]>([
    {
      id: '1',
      date: new Date().toISOString().slice(0, 10),
      ph: '',
      freeCl: '',
      alk: '',
      calcium: '',
      cya: '',
      salt: '',
      note: '',
    },
  ]);

  const update = (id: string, field: keyof LogEntry, value: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)));
  };

  const addRow = () => {
    setEntries((prev) => [
      ...prev,
      { id: String(Date.now()), date: new Date().toISOString().slice(0, 10), ph: '', freeCl: '', alk: '', calcium: '', cya: '', salt: '', note: '' },
    ]);
  };

  const removeRow = (id: string) => {
    setEntries((prev) => (prev.length > 1 ? prev.filter((e) => e.id !== id) : prev));
  };

  const exportCsv = () => {
    downloadCsv('pool-water-testing-log.csv', [
      ['Date', 'pH', 'Free Chlorine (ppm)', 'Total Alkalinity (ppm)', 'Calcium Hardness (ppm)', 'CYA (ppm)', 'Salt (ppm)', 'Notes'],
      ...entries.map((e) => [e.date, e.ph, e.freeCl, e.alk, e.calcium, e.cya, e.salt, e.note]),
    ]);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">Pool Water Testing Log</h1>
          <p className="mt-2 text-base text-[#62758A]">
            Record water measurements chronologically and export a clean CSV spreadsheet or printable log.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#102A43] bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded-lg hover:bg-[#D3EEFC]/75">
            <Download className="w-4 h-4" />
            Download CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#147DCE] rounded-lg hover:bg-[#0F67AC]">
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[760px]">
            <thead>
              <tr className="border-b border-[#9FD0E8] text-[#62758A]">
                <th className="pb-2 pr-2 font-semibold text-[#102A43]">Date</th>
                <th className="pb-2 px-2 font-medium">pH</th>
                <th className="pb-2 px-2 font-medium">Free Cl</th>
                <th className="pb-2 px-2 font-medium">Alkalinity</th>
                <th className="pb-2 px-2 font-medium">Calcium</th>
                <th className="pb-2 px-2 font-medium">CYA</th>
                <th className="pb-2 px-2 font-medium">Salt</th>
                <th className="pb-2 px-2 font-medium">Notes</th>
                <th className="pb-2 pl-2 no-print" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A8D5EC]">
              {entries.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 pr-2"><input type="date" value={row.date} onChange={(e) => update(row.id, 'date', e.target.value)} className="px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.ph} onChange={(e) => update(row.id, 'ph', e.target.value)} placeholder="7.4" className="w-16 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.freeCl} onChange={(e) => update(row.id, 'freeCl', e.target.value)} placeholder="ppm" className="w-16 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.alk} onChange={(e) => update(row.id, 'alk', e.target.value)} placeholder="ppm" className="w-20 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.calcium} onChange={(e) => update(row.id, 'calcium', e.target.value)} placeholder="ppm" className="w-20 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.cya} onChange={(e) => update(row.id, 'cya', e.target.value)} placeholder="ppm" className="w-16 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.salt} onChange={(e) => update(row.id, 'salt', e.target.value)} placeholder="ppm" className="w-20 px-2 py-1.5 border border-[#9FD0E8] rounded-md font-[JetBrains_Mono]" /></td>
                  <td className="py-2 px-1"><input value={row.note} onChange={(e) => update(row.id, 'note', e.target.value)} placeholder="Optional note" className="w-full min-w-[140px] px-2 py-1.5 border border-[#9FD0E8] rounded-md" /></td>
                  <td className="py-2 pl-2 no-print">
                    <button type="button" onClick={() => removeRow(row.id)} aria-label="Remove row" className="p-1.5 text-[#62758A] hover:text-[#D94848]">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" onClick={addRow} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#147DCE] bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg hover:bg-[#E8F1F8] no-print">
          <Plus className="w-3.5 h-3.5" />
          Add test row
        </button>

        <p className="text-xs text-[#62758A] pt-2 border-t border-[#9FD0E8]">
          Note: Recording tools do not automatically classify water as safe or unsafe. Consult published guidelines and professional judgement for interpretation.
        </p>
      </div>

      <ToolCta />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TOOL 4: Pool Volume Calculator                                      */
/* ------------------------------------------------------------------ */

export function VolumeCalculatorTool() {
  const [shape, setShape] = useState<'rectangular' | 'circular' | 'oval' | 'custom'>('rectangular');
  const [unit, setUnit] = useState<'ft' | 'm'>('ft');
  const [length, setLength] = useState('30');
  const [width, setWidth] = useState('15');
  const [diameter, setDiameter] = useState('20');
  const [shallowDepth, setShallowDepth] = useState('3.5');
  const [deepDepth, setDeepDepth] = useState('6.5');

  const L = Number(length) || 0;
  const W = Number(width) || 0;
  const D = Number(diameter) || 0;
  const avgDepth = ((Number(shallowDepth) || 0) + (Number(deepDepth) || 0)) / 2;

  let cubicMeters = 0;
  let formula = '';
  let usGallons = 0;

  if (shape === 'rectangular') {
    const rawVol = L * W * avgDepth;
    if (unit === 'ft') {
      usGallons = rawVol * 7.48052;
      cubicMeters = usGallons / 264.172;
      formula = `Length × Width × Avg Depth × 7.48 = ${L} × ${W} × ${avgDepth.toFixed(2)} × 7.48`;
    } else {
      cubicMeters = rawVol;
      usGallons = cubicMeters * 264.172;
      formula = `Length × Width × Avg Depth × 1,000 L/m³ = ${L} × ${W} × ${avgDepth.toFixed(2)} × 1,000`;
    }
  } else if (shape === 'circular') {
    const r = D / 2;
    const rawVol = Math.PI * r * r * avgDepth;
    if (unit === 'ft') {
      usGallons = rawVol * 7.48052;
      cubicMeters = usGallons / 264.172;
      formula = `π × (Diameter / 2)² × Avg Depth × 7.48 = 3.1416 × ${(r).toFixed(2)}² × ${avgDepth.toFixed(2)} × 7.48`;
    } else {
      cubicMeters = rawVol;
      usGallons = cubicMeters * 264.172;
      formula = `π × (Diameter / 2)² × Avg Depth × 1,000 L/m³ = 3.1416 × ${(r).toFixed(2)}² × ${avgDepth.toFixed(2)} × 1,000`;
    }
  } else if (shape === 'oval') {
    const rawVol = Math.PI * (L / 2) * (W / 2) * avgDepth;
    if (unit === 'ft') {
      usGallons = rawVol * 7.48052;
      cubicMeters = usGallons / 264.172;
      formula = `π × (Length / 2) × (Width / 2) × Avg Depth × 7.48`;
    } else {
      cubicMeters = rawVol;
      usGallons = cubicMeters * 264.172;
      formula = `π × (Length / 2) × (Width / 2) × Avg Depth × 1,000 L/m³`;
    }
  } else {
    // Kidney / irregular estimate using ~0.85 footprint multiplier
    const rawVol = L * W * 0.85 * avgDepth;
    if (unit === 'ft') {
      usGallons = rawVol * 7.48052;
      cubicMeters = usGallons / 264.172;
      formula = `Approx. Length × Avg Width × 0.85 × Avg Depth × 7.48 (irregular / kidney estimate)`;
    } else {
      cubicMeters = rawVol;
      usGallons = cubicMeters * 264.172;
      formula = `Approx. Length × Avg Width × 0.85 × Avg Depth × 1,000 L/m³ (irregular / kidney estimate)`;
    }
  }

  const litres = cubicMeters * 1000;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">Pool Volume Calculator</h1>
        <p className="mt-2 text-base text-[#62758A]">
          Calculate estimated swimming pool capacity in US gallons and litres with the exact formula displayed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg">
              {(
                [
                  { id: 'rectangular', label: 'Rectangular' },
                  { id: 'circular', label: 'Circular' },
                  { id: 'oval', label: 'Oval' },
                  { id: 'custom', label: 'Kidney / Custom' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setShape(s.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    shape === s.id ? 'bg-[#EAF6FE]/90 text-[#102A43] shadow-sm' : 'text-[#62758A] hover:text-[#102A43]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg">
              {(['ft', 'm'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    unit === u ? 'bg-[#102A43] text-white' : 'text-[#62758A]'
                  }`}
                >
                  {u === 'ft' ? 'Feet (ft)' : 'Metres (m)'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {shape === 'circular' ? (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Diameter ({unit})</label>
                <input type="number" min="0" step="0.1" value={diameter} onChange={(e) => setDiameter(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Length ({unit})</label>
                  <input type="number" min="0" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">{shape === 'custom' ? 'Average width' : 'Width'} ({unit})</label>
                  <input type="number" min="0" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Shallow end depth ({unit})</label>
              <input type="number" min="0" step="0.1" value={shallowDepth} onChange={(e) => setShallowDepth(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Deep end depth ({unit})</label>
              <input type="number" min="0" step="0.1" value={deepDepth} onChange={(e) => setDeepDepth(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg font-[JetBrains_Mono]" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-6 space-y-5">
          <div>
            <div className="text-xs text-[#62758A]">Estimated volume (US gallons)</div>
            <div className="font-[JetBrains_Mono] text-3xl font-bold text-[#102A43] tabular-nums mt-1">
              {Math.round(usGallons).toLocaleString()} gal
            </div>
          </div>
          <div className="pt-4 border-t border-[#9FD0E8]">
            <div className="text-xs text-[#62758A]">Estimated volume (litres)</div>
            <div className="font-[JetBrains_Mono] text-2xl font-bold text-[#147DCE] tabular-nums mt-1">
              {Math.round(litres).toLocaleString()} L
            </div>
          </div>
          <div className="pt-4 border-t border-[#9FD0E8] space-y-1.5">
            <div className="text-xs font-semibold text-[#102A43]">Formula used</div>
            <p className="font-[JetBrains_Mono] text-xs text-[#62758A] leading-relaxed">{formula}</p>
          </div>
          <p className="text-xs text-[#62758A] leading-relaxed">
            Actual volume depends on wall slopes, steps, benches, and sun shelves. Treat these figures as practical estimates.
          </p>
        </div>
      </div>

      <ToolCta />
    </div>
  );
}
