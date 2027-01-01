import { useEffect, useState } from 'react';
import { ArrowRight, ClipboardPlus, Droplets, FileText, UserPlus } from 'lucide-react';
import { Link } from './RouterContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import type { DashboardSummary } from '../types.ts';

export function DashboardHome() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authFetch('/api/dashboard')
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || 'Failed to load dashboard.');
        setData(json);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#D94848]/30 p-6 text-sm text-[#A82A2A]">
        {error || 'Unable to load dashboard metrics.'}
      </div>
    );
  }

  const isEmpty = data.totalCustomers === 0 && data.totalPools === 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102A43]">Dashboard</h1>
          <p className="text-sm text-[#62758A] mt-1">
            Live overview from your account database · {data.totalPools} / {data.poolLimit} pools used ({data.plan} plan)
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link to="/app/customers" className="bg-[#EAF6FE]/90 hover:border-[#147DCE] border border-[#9FD0E8] rounded-xl p-4 flex items-center gap-3 transition-colors">
          <UserPlus className="w-5 h-5 text-[#147DCE] shrink-0" />
          <span className="text-sm font-semibold text-[#102A43]">Add customer</span>
        </Link>
        <Link to="/app/pools" className="bg-[#EAF6FE]/90 hover:border-[#147DCE] border border-[#9FD0E8] rounded-xl p-4 flex items-center gap-3 transition-colors">
          <Droplets className="w-5 h-5 text-[#147DCE] shrink-0" />
          <span className="text-sm font-semibold text-[#102A43]">Add pool</span>
        </Link>
        <Link to="/app/visits/new" className="bg-[#147DCE] hover:bg-[#0F67AC] text-white rounded-xl p-4 flex items-center gap-3 transition-colors">
          <ClipboardPlus className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">Record pool visit</span>
        </Link>
        <Link to="/app/reports" className="bg-[#EAF6FE]/90 hover:border-[#147DCE] border border-[#9FD0E8] rounded-xl p-4 flex items-center gap-3 transition-colors">
          <FileText className="w-5 h-5 text-[#147DCE] shrink-0" />
          <span className="text-sm font-semibold text-[#102A43]">View reports</span>
        </Link>
      </div>

      {/* KPI Metrics (real DB values only) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total customers', value: data.totalCustomers },
          { label: 'Registered pools', value: data.totalPools },
          { label: 'Visits this month', value: data.visitsThisMonth },
          { label: 'Reports generated', value: data.reportsGenerated },
          { label: 'Draft reports', value: data.draftReports },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-5">
            <div className="text-xs text-[#62758A]">{kpi.label}</div>
            <div className="font-[JetBrains_Mono] text-2xl sm:text-3xl font-bold text-[#102A43] tabular-nums mt-1.5">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Empty state onboarding OR Recent Activity */}
      {isEmpty ? (
        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-10 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#102A43]">
            Welcome to watchmypool.com! Start by adding your first customer.
          </h2>
          <p className="text-sm text-[#62758A] max-w-md mx-auto">
            Once you add a customer and their pool, you can record water readings, attach photos, and generate customer-ready PDF reports in under 60 seconds.
          </p>
          <div className="pt-2">
            <Link
              to="/app/customers"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg"
            >
              Add first customer
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#9FD0E8] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102A43]">Recent service visits</h2>
            <Link to="/app/visits" className="text-xs font-semibold text-[#147DCE] hover:underline">
              View all
            </Link>
          </div>
          {data.recentVisits.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#62758A]">
              No service visits recorded yet.{' '}
              <Link to="/app/visits/new" className="font-semibold text-[#147DCE] hover:underline">
                Record your first visit
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#9FD0E8] text-xs text-[#62758A] bg-[#D3EEFC]/75/60">
                    <th className="py-2.5 px-6 font-medium">Customer</th>
                    <th className="py-2.5 px-4 font-medium">Pool</th>
                    <th className="py-2.5 px-4 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A8D5EC]">
                  {data.recentVisits.map((v) => (
                    <tr key={v.id} className="h-12 hover:bg-[#D3EEFC]/75/60 transition-colors">
                      <td className="px-6 font-medium text-[#102A43]">{v.customerName}</td>
                      <td className="px-4 text-[#62758A]">{v.poolName}</td>
                      <td className="px-4 font-[JetBrains_Mono] text-xs text-[#62758A] tabular-nums">{v.visitDate}</td>
                      <td className="px-4">
                        <span className={`text-xs font-semibold capitalize ${v.status === 'completed' ? 'text-[#16A36A]' : 'text-[#E5A000]'}`}>
                          {v.status}
                        </span>
                      </td>
                      <td className="px-6 text-right">
                        <Link
                          to={v.reportId ? `/app/reports?visit=${v.id}` : `/app/visits/${v.id}`}
                          className="text-xs font-semibold text-[#147DCE] hover:underline whitespace-nowrap"
                        >
                          {v.reportId ? 'Open report' : 'Continue draft'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
