import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  Mail,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useRouter } from './RouterContext.tsx';
import { useAuth } from './AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { WATER_READING_FIELDS } from '../lib/constants.ts';
import { generateServiceReportPdf } from '../lib/pdf.ts';
import type { ServiceVisitDetail, SharedToken, WaterReading } from '../types.ts';

interface ReportListItem {
  id: number;
  visitId: number;
  reportRef: string;
  generatedAt: string;
  visitDate: string;
  visitType: string;
  customerName: string;
  customerEmail: string;
  poolName: string;
  lastEmailedTo: string | null;
}

export function ReportsModule() {
  const { search } = useRouter();
  const { profile, emailConfigured } = useAuth();
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVisit, setActiveVisit] = useState<ServiceVisitDetail | null>(null);
  const [activeReport, setActiveReport] = useState<ReportListItem | null>(null);
  const [tokens, setTokens] = useState<SharedToken[]>([]);
  const [newLinkUrl, setNewLinkUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [expiryDays, setExpiryDays] = useState(30);
  const [toEmail, setToEmail] = useState('');
  const [emailStatus, setEmailStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/reports');
      const json = await res.json();
      const list: ReportListItem[] = json.reports ?? [];
      setReports(list);

      const visitParam = new URLSearchParams(search).get('visit');
      if (visitParam) {
        const match = list.find((r) => String(r.visitId) === visitParam);
        if (match) {
          await openPreview(match);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const openPreview = async (item: ReportListItem) => {
    setActiveReport(item);
    setNewLinkUrl(null);
    setEmailStatus(null);
    setToEmail(item.customerEmail || '');
    try {
      const [vRes, tRes] = await Promise.all([
        authFetch(`/api/visits/${item.visitId}`),
        authFetch(`/api/reports/${item.id}/tokens`),
      ]);
      const vJson = await vRes.json();
      const tJson = await tRes.json();
      if (vRes.ok) setActiveVisit(vJson.visit);
      if (tRes.ok) setTokens(tJson.tokens ?? []);
    } catch {
      // ignore
    }
  };

  const createShareLink = async () => {
    if (!activeReport) return;
    const res = await authFetch(`/api/reports/${activeReport.id}/tokens`, {
      method: 'POST',
      body: JSON.stringify({ label: 'Customer report link', expiresInDays: expiryDays }),
    });
    const json = await res.json();
    if (res.ok && json.sharePath) {
      const fullUrl = `${window.location.origin}${json.sharePath}`;
      setNewLinkUrl(fullUrl);
      setTokens((prev) => [json.token, ...prev]);
    }
  };

  const revokeToken = async (tokenId: number) => {
    const res = await authFetch(`/api/reports/tokens/${tokenId}`, { method: 'DELETE' });
    if (res.ok) {
      setTokens((prev) =>
        prev.map((t) => (t.id === tokenId ? { ...t, revokedAt: new Date().toISOString() } : t)),
      );
    }
  };

  const handleSendEmail = async () => {
    if (!activeReport || !toEmail.trim()) return;
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const res = await authFetch(`/api/reports/${activeReport.id}/email`, {
        method: 'POST',
        body: JSON.stringify({ toEmail: toEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setEmailStatus({ type: 'err', text: json.error || 'Could not send email.' });
      } else {
        setEmailStatus({ type: 'ok', text: `Report emailed to ${toEmail.trim()}.` });
      }
    } catch {
      setEmailStatus({ type: 'err', text: 'Failed to contact email server.' });
    } finally {
      setSendingEmail(false);
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#102A43]">Service Reports</h1>
        <p className="text-sm text-[#62758A]">Preview, download branded PDFs, send emails, or create revocable private report links.</p>
      </div>

      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-[#D3EEFC]/75 rounded animate-pulse" />)}
          </div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#62758A]">
            No completed reports yet. Mark a service visit as completed to generate a customer-ready PDF report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A] bg-[#D3EEFC]/75/60">
                  <th className="py-2.5 px-5 font-medium">Reference</th>
                  <th className="py-2.5 px-4 font-medium">Customer & pool</th>
                  <th className="py-2.5 px-4 font-medium">Visit date</th>
                  <th className="py-2.5 px-4 font-medium">Emailed</th>
                  <th className="py-2.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A8D5EC]">
                {reports.map((r) => (
                  <tr key={r.id} className="h-12 hover:bg-[#D3EEFC]/75/60">
                    <td className="px-5 font-[JetBrains_Mono] text-xs font-semibold text-[#147DCE]">{r.reportRef}</td>
                    <td className="px-4">
                      <div className="font-semibold text-[#102A43]">{r.customerName}</div>
                      <div className="text-xs text-[#62758A]">{r.poolName}</div>
                    </td>
                    <td className="px-4 font-[JetBrains_Mono] text-xs text-[#62758A] tabular-nums">{r.visitDate}</td>
                    <td className="px-4 text-xs text-[#62758A]">{r.lastEmailedTo || 'Not emailed'}</td>
                    <td className="px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openPreview(r)}
                        className="text-xs font-semibold text-[#147DCE] hover:underline"
                      >
                        Open & share
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Preview & Share Modal */}
      {activeReport && activeVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/45">
          <div className="w-full max-w-4xl bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-[#EAF6FE]/90 border-b border-[#9FD0E8] px-6 py-4 flex flex-wrap items-center justify-between gap-3 no-print">
              <div>
                <div className="font-[JetBrains_Mono] text-xs text-[#147DCE] font-semibold">{activeReport.reportRef}</div>
                <h2 className="text-lg font-bold text-[#102A43]">{activeVisit.customerName} — {activeVisit.poolName}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => generateServiceReportPdf(activeVisit, profile, { download: true })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102A43] border border-[#9FD0E8] rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button type="button" onClick={() => { setActiveReport(null); setActiveVisit(null); }} aria-label="Close preview" className="p-1.5 text-[#62758A]">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-8">
              {/* Visual Report Preview */}
              <div className="border border-[#9FD0E8] rounded-xl overflow-hidden">
                <div className="bg-[#102A43] text-white px-6 py-5 flex justify-between items-center">
                  <div>
                    <div className="font-[Manrope] font-bold text-lg">{profile?.companyName || 'watchmypool.com'}</div>
                    <div className="text-xs text-white/75">{[profile?.businessPhone, profile?.businessEmail].filter(Boolean).join(' · ')}</div>
                  </div>
                  <div className="text-right font-[JetBrains_Mono] text-xs text-[#35B6E8]">{activeReport.reportRef}</div>
                </div>
                <div className="p-6 space-y-5 text-sm">
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#9FD0E8]">
                    <div>
                      <div className="text-xs text-[#62758A]">Customer</div>
                      <div className="font-bold text-[#102A43]">{activeVisit.customerName}</div>
                      <div className="text-xs text-[#62758A]">{activeVisit.poolName} ({activeVisit.poolType})</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-[#62758A]">Date</div>
                      <div className="font-[JetBrains_Mono] font-semibold tabular-nums">{activeVisit.visitDate}</div>
                      <div className="text-xs text-[#62758A]">{activeVisit.visitType}</div>
                    </div>
                  </div>

                  {(() => {
                    const recorded = WATER_READING_FIELDS.filter((f) => {
                      const val = activeVisit.readings?.[f.key as keyof WaterReading];
                      return val !== null && val !== undefined && String(val).trim() !== '';
                    });
                    if (!recorded.length) return null;
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {recorded.map((f) => {
                          const val = activeVisit.readings?.[f.key as keyof WaterReading];
                          const unitLabel = f.unit === 'temp' ? `°${activeVisit.readings?.tempUnit || 'F'}` : f.unit;
                          return (
                            <div key={f.key} className="bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg px-3 py-2">
                              <div className="text-[11px] text-[#62758A]">{f.label}</div>
                              <div className="font-[JetBrains_Mono] text-sm font-bold text-[#102A43] tabular-nums">{val}{unitLabel ? ` ${unitLabel}` : ''}</div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {activeVisit.tasks.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-[#102A43] mb-1.5">Tasks completed</div>
                      <ul className="grid grid-cols-2 gap-1 text-xs text-[#172B4D]">
                        {activeVisit.tasks.map((t, i) => <li key={i}>✓ {t.taskName}</li>)}
                      </ul>
                    </div>
                  )}

                  {activeVisit.generalNotes && (
                    <div className="bg-[#D3EEFC]/75 p-3.5 rounded-lg text-xs text-[#172B4D] whitespace-pre-wrap">
                      {activeVisit.generalNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Share & Email Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
                {/* Private Share Links */}
                <div className="border border-[#9FD0E8] rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A43]">
                    <Link2 className="w-4 h-4 text-[#147DCE]" />
                    <span>Private customer link</span>
                  </div>
                  <p className="text-xs text-[#62758A]">
                    Links use unpredictable cryptographic tokens, never expose database IDs, and can be revoked anytime.
                  </p>
                  <div className="flex gap-2">
                    <select value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} className="px-2.5 py-2 text-xs border border-[#9FD0E8] rounded-lg bg-[#EAF6FE]/90">
                      <option value={7}>Expires in 7 days</option>
                      <option value={30}>Expires in 30 days</option>
                      <option value={90}>Expires in 90 days</option>
                    </select>
                    <button type="button" onClick={createShareLink} className="px-3.5 py-2 text-xs font-semibold text-white bg-[#102A43] hover:bg-[#147DCE] rounded-lg">
                      Create link
                    </button>
                  </div>

                  {newLinkUrl && (
                    <div className="bg-[#16A36A]/10 border border-[#16A36A]/30 rounded-lg p-3 space-y-2">
                      <div className="text-[11px] font-semibold text-[#106B46]">New link ready (copy now — shown once for security)</div>
                      <div className="flex items-center gap-2">
                        <input readOnly value={newLinkUrl} className="flex-1 text-xs px-2 py-1.5 bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded font-[JetBrains_Mono]" />
                        <button type="button" onClick={() => copyText(newLinkUrl)} className="px-2.5 py-1.5 bg-[#EAF6FE]/90 border border-[#9FD0E8] rounded text-xs font-semibold inline-flex items-center gap-1">
                          {copied ? <Check className="w-3.5 h-3.5 text-[#16A36A]" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}

                  {tokens.length > 0 && (
                    <ul className="divide-y divide-[#A8D5EC] text-xs">
                      {tokens.map((t) => (
                        <li key={t.id} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-medium text-[#102A43]">{t.label} · {t.viewCount} views</div>
                            <div className="text-[11px] text-[#62758A]">
                              {t.revokedAt ? 'Revoked' : `Expires ${new Date(t.expiresAt).toLocaleDateString()}`}
                            </div>
                          </div>
                          {!t.revokedAt && (
                            <button type="button" onClick={() => revokeToken(t.id)} aria-label="Revoke link" className="text-[#D94848] hover:underline inline-flex items-center gap-1">
                              <Trash2 className="w-3.5 h-3.5" />
                              Revoke
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Email Delivery */}
                <div className="border border-[#9FD0E8] rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A43]">
                    <Mail className="w-4 h-4 text-[#147DCE]" />
                    <span>Email delivery</span>
                  </div>
                  {!emailConfigured && (
                    <p className="text-xs text-[#62758A] bg-[#D3EEFC]/75 border border-[#9FD0E8] p-3 rounded-lg">
                      Configure <code className="font-[JetBrains_Mono]">RESEND_API_KEY</code> and <code className="font-[JetBrains_Mono]">EMAIL_FROM</code> in server environment variables to send automated report emails directly.
                    </p>
                  )}
                  <div className="space-y-2.5">
                    <input
                      type="email"
                      value={toEmail}
                      onChange={(e) => setToEmail(e.target.value)}
                      placeholder="customer@example.com"
                      className="w-full px-3 py-2 text-xs border border-[#9FD0E8] rounded-lg"
                    />
                    <button
                      type="button"
                      disabled={sendingEmail || !toEmail.trim()}
                      onClick={handleSendEmail}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] disabled:opacity-50 rounded-lg"
                    >
                      {sendingEmail ? 'Sending...' : 'Send report email'}
                    </button>
                    {emailStatus && (
                      <p className={`text-xs font-medium ${emailStatus.type === 'ok' ? 'text-[#16A36A]' : 'text-[#D94848]'}`}>
                        {emailStatus.text}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
