import { useEffect, useState } from 'react';
import { Check, Printer } from 'lucide-react';
import { WATER_READING_FIELDS } from '../lib/constants.ts';
import type { WaterReading } from '../types.ts';

interface SharedReportPayload {
  reportRef: string;
  generatedAt: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  technicianName: string;
  visitType: string;
  generalNotes: string;
  customerName: string;
  poolName: string;
  poolAddress: string;
  poolType: string;
  waterType: string;
  readings: WaterReading | null;
  tasks: Array<{ taskName: string }>;
  chemicals: Array<{ productName: string; productType: string; quantity: string; unit: string; notes: string }>;
  photos: Array<{ category: string; caption: string; dataUrl: string }>;
  business: {
    companyName?: string;
    businessAddress?: string;
    businessPhone?: string;
    businessEmail?: string;
    website?: string;
    reportFooterText?: string;
  } | null;
}

export function SharedReportPage({ token }: { token: string }) {
  const [report, setReport] = useState<SharedReportPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/shared-reports/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || 'This report link is unavailable.');
        } else {
          setReport(data.report);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load this report right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-2xl h-72 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] animate-pulse" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-[#102A43]">Report unavailable</h1>
          <p className="text-sm text-[#62758A]">{error || 'This private link could not be found.'}</p>
        </div>
      </div>
    );
  }

  const readings = WATER_READING_FIELDS.filter((f) => {
    const val = report.readings?.[f.key as keyof WaterReading];
    return val !== null && val !== undefined && String(val).trim() !== '';
  });

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex justify-end no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>

        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden shadow-sm">
          <div className="bg-[#102A43] text-white px-6 py-6 flex flex-wrap justify-between gap-4">
            <div>
              <div className="font-[Manrope] text-2xl font-bold">{report.business?.companyName || 'watchmypool.com'}</div>
              <div className="text-xs text-white/75 mt-1">
                {[report.business?.businessPhone, report.business?.businessEmail, report.business?.website]
                  .filter(Boolean)
                  .join(' · ') || 'Pool Service Report'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-white/70">SERVICE REPORT</div>
              <div className="font-[JetBrains_Mono] text-sm text-[#35B6E8]">{report.reportRef}</div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#9FD0E8] text-sm">
              <div>
                <div className="text-xs text-[#62758A]">Customer & Pool</div>
                <div className="font-bold text-[#102A43] mt-0.5">{report.customerName}</div>
                <div className="text-[#172B4D]">{report.poolName}</div>
                <div className="text-xs text-[#62758A]">{report.poolType} · {report.waterType}</div>
                {report.poolAddress && <div className="text-xs text-[#62758A] mt-0.5">{report.poolAddress}</div>}
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-[#62758A]">Visit summary</div>
                <div className="font-bold text-[#102A43] mt-0.5 tabular-nums">{report.visitDate}</div>
                <div className="text-[#172B4D]">{report.visitType}</div>
                {report.technicianName && <div className="text-xs text-[#62758A]">Technician: {report.technicianName}</div>}
              </div>
            </div>

            {readings.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-[#102A43] mb-3">Water test readings</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {readings.map((f) => {
                    const val = report.readings?.[f.key as keyof WaterReading];
                    const unitLabel = f.unit === 'temp' ? `°${report.readings?.tempUnit || 'F'}` : f.unit;
                    return (
                      <div key={f.key} className="bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg px-3.5 py-3">
                        <div className="text-xs text-[#62758A]">{f.label}</div>
                        <div className="font-[JetBrains_Mono] text-base font-bold text-[#102A43] tabular-nums mt-0.5">
                          {val}{unitLabel ? ` ${unitLabel}` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {report.tasks.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-[#102A43] mb-2.5">Maintenance completed</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#172B4D]">
                  {report.tasks.map((t, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#16A36A] shrink-0" />
                      <span>{t.taskName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.chemicals.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-[#102A43] mb-2.5">Chemicals recorded</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A]">
                        <th className="pb-2 font-medium">Product</th>
                        <th className="pb-2 font-medium">Type</th>
                        <th className="pb-2 font-medium">Quantity</th>
                        <th className="pb-2 font-medium">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A8D5EC]">
                      {report.chemicals.map((c, idx) => (
                        <tr key={idx} className="h-10">
                          <td className="font-medium text-[#102A43]">{c.productName}</td>
                          <td className="text-[#62758A]">{c.productType}</td>
                          <td className="font-[JetBrains_Mono] tabular-nums">{c.quantity} {c.unit}</td>
                          <td className="text-[#62758A]">{c.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {report.generalNotes && (
              <div>
                <h2 className="text-sm font-bold text-[#102A43] mb-2">Technician notes</h2>
                <p className="text-sm text-[#172B4D] bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg p-4 whitespace-pre-wrap leading-relaxed">
                  {report.generalNotes}
                </p>
              </div>
            )}

            {report.photos.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-[#102A43] mb-3">Service photos</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {report.photos.map((p, idx) => (
                    <figure key={idx} className="space-y-1.5">
                      <img src={p.dataUrl} alt={p.caption || `${p.category} photo`} className="w-full h-52 object-cover rounded-lg border border-[#9FD0E8]" referrerPolicy="no-referrer" />
                      <figcaption className="text-xs text-[#62758A]">
                        {p.category.charAt(0).toUpperCase() + p.category.slice(1)}{p.caption ? ` · ${p.caption}` : ''}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-5 border-t border-[#9FD0E8] flex flex-wrap justify-between gap-2 text-xs text-[#62758A]">
              <span>{report.business?.reportFooterText || 'Generated with watchmypool.com'}</span>
              <span>Powered by watchmypool.com</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
