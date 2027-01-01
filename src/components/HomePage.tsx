import { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Camera,
  Check,
  ClipboardList,
  Droplets,
  FileText,
  History,
  Smartphone,
  Users,
} from 'lucide-react';
import { Link } from './RouterContext.tsx';

const HERO_IMG = `${import.meta.env.BASE_URL}src/assets/images/hero_pool_maintenance_1798765043434.jpg`;
const TESTING_IMG = `${import.meta.env.BASE_URL}src/assets/images/pool_water_testing_1798765044102.jpg`;
const EQUIPMENT_IMG = `${import.meta.env.BASE_URL}src/assets/images/pool_equipment_pad_1798765045013.jpg`;
const LAP_IMG = `${import.meta.env.BASE_URL}src/assets/images/pool_commercial_lap_1798765044766.jpg`;

const FEATURES = [
  {
    icon: Users,
    title: 'Customer management',
    desc: 'Store contact details, gate notes, property addresses, and full visit history for every homeowner or commercial account.',
  },
  {
    icon: Droplets,
    title: 'Water testing records',
    desc: 'Log pH, free chlorine, alkalinity, calcium hardness, CYA, salt, and temperature in metric or imperial units. Blank fields stay blank.',
  },
  {
    icon: ClipboardList,
    title: 'Service visit documentation',
    desc: 'Tick off skimming, vacuuming, brushing, baskets, filter checks, and custom tasks, plus exact chemical quantities applied.',
  },
  {
    icon: FileText,
    title: 'Customer-ready PDF reports',
    desc: 'Generate a clean, branded PDF report with unique reference numbers, clear tables, notes, and embedded photos right after each visit.',
  },
  {
    icon: Camera,
    title: 'Photo attachments',
    desc: 'Upload compressed before, after, equipment, and issue photos so owners see the exact condition of their pool.',
  },
  {
    icon: History,
    title: 'Pool service history',
    desc: 'Review chronological visits and water-reading trends for each pool before arriving on site.',
  },
];

const FREE_TOOLS = [
  {
    to: '/pool-service-report-template',
    icon: FileText,
    title: 'Pool service report template',
    desc: 'Enter pool info, readings, and completed tasks to preview and print a formatted example report.',
  },
  {
    to: '/pool-maintenance-log',
    icon: ClipboardList,
    title: 'Pool maintenance log',
    desc: 'Interactive weekly maintenance checklist with technician notes and printable export.',
  },
  {
    to: '/pool-water-testing-log',
    icon: Droplets,
    title: 'Pool water testing log',
    desc: 'Log water test measurements side by side and download a clean CSV or printable sheet.',
  },
  {
    to: '/pool-volume-calculator',
    icon: Calculator,
    title: 'Pool volume calculator',
    desc: 'Estimate volume in US gallons and litres for rectangular, circular, oval, and custom pools.',
  },
];

function WaveDivider({ flip = false, color = 'rgba(220, 243, 253, 0.72)' }: { flip?: boolean; color?: string }) {
  return (
    <div className={`w-full overflow-hidden leading-none pointer-events-none select-none ${flip ? 'rotate-180' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 1440 64" fill="none" preserveAspectRatio="none" className="w-full h-10 sm:h-14 block">
        <path
          d="M0 24 C200 62, 420 -8, 680 28 C940 64, 1200 2, 1440 30 L1440 64 L0 64 Z"
          fill="rgba(53, 182, 232, 0.22)"
        />
        <path
          d="M0 36 C260 6, 520 66, 780 34 C1040 2, 1260 58, 1440 24 L1440 64 L0 64 Z"
          fill={color}
        />
      </svg>
    </div>
  );
}

export function HomePage() {
  const [previewTab, setPreviewTab] = useState<'dashboard' | 'report' | 'mobile'>('report');

  return (
    <div>
      {/* Hero Section with sky-blue water-wave backdrop */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#9ED8F6] via-[#BCE6FA] to-[#D4F0FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0B253A] leading-[1.08] text-balance">
              Every Pool Visit. Properly Documented.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#244763] leading-relaxed max-w-xl">
              Record water readings, track maintenance work, and send professional pool service reports to your customers in seconds. Built for independent pool technicians and small service businesses.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B6FC2] hover:bg-[#08589B] rounded-lg transition-colors whitespace-nowrap shadow-sm"
              >
                Start Your Free Trial
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B253A] bg-[#EBF8FF]/90 hover:bg-[#F5FCFF] border border-[#8FC7E5] rounded-lg transition-colors whitespace-nowrap"
              >
                See How It Works
              </Link>
            </div>
            <p className="mt-7 text-xs sm:text-sm text-[#244763] flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>Built for independent pool professionals</span>
              <span aria-hidden="true">·</span>
              <span>Mobile-friendly service reporting</span>
              <span aria-hidden="true">·</span>
              <span>Customer-ready PDFs</span>
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#8FC7E5] shadow-md bg-[#0B253A]">
              <img
                src={HERO_IMG}
                alt="Sunlit residential swimming pool maintained cleanly with limestone coping"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
        <WaveDivider color="rgba(220, 243, 253, 0.45)" />
      </section>

      {/* Problem Section */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B253A] text-balance">
              Still Managing Pool Visits With Notes and Spreadsheets?
            </h2>
            <p className="mt-3 text-base text-[#2D526E] leading-relaxed">
              Full CRM suites overwhelm small operators with features you never open. Paper tags disappear in the weather. watchmypool.com keeps service reporting simple, searchable, and fast.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01.',
                title: 'Missing service records',
                problem: 'Door hangers blow away and phone notes bury old visit details across dozens of pools.',
                solution: 'Every visit is saved under the exact customer and pool with date, technician, tasks, and notes.',
              },
              {
                num: '02.',
                title: 'Time-consuming customer updates',
                problem: 'Typing evening texts or formatting manual documents turns a 30-minute stop into unpaid admin.',
                solution: 'Finish your poolside entry and export a branded PDF or private share link in under 60 seconds.',
              },
              {
                num: '03.',
                title: 'Hard to track previous water readings',
                problem: 'Without chronological logs, spotting slow pH drift or stabilizer buildup means guessing from memory.',
                solution: 'Review past measurements side by side for each pool, with charts drawn only when enough data exists.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="sky-card rounded-xl border p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <span className="font-[JetBrains_Mono] text-xs font-semibold text-[#0B6FC2]">{item.num}</span>
                  <h3 className="mt-2 text-lg font-bold text-[#0B253A]">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-[#355A76] leading-relaxed">{item.problem}</p>
                </div>
                <p className="mt-5 pt-4 border-t border-[#A9D6EC] text-sm font-medium text-[#0B253A] leading-relaxed">
                  {item.solution}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider color="rgba(167, 220, 246, 0.58)" />

      {/* Interactive Product Preview */}
      <section className="py-16 lg:py-24 bg-[#A7DCF6]/58 border-b border-[#90C8E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B253A] text-balance">
                Spend Less Time Writing Reports. More Time Servicing Pools.
              </h2>
              <p className="mt-3 text-base text-[#244763]">
                Inspect the workflow technicians use every working day — clearly labelled example preview below.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#E6F5FE]/85 border border-[#92C8E4] rounded-lg self-start">
              {(
                [
                  { id: 'report', label: 'Service report' },
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'mobile', label: 'Mobile visit form' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    previewTab === tab.id
                      ? 'bg-[#0B6FC2] text-white shadow-sm'
                      : 'text-[#244763] hover:text-[#0B253A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-[#8FC7E5] bg-[#DCF3FD]/70 p-4 sm:p-8 backdrop-blur-sm">
            {previewTab === 'report' && (
              <div className="max-w-3xl mx-auto bg-[#F4FBFF] rounded-xl border border-[#9FD0E8] overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-[#0B253A] to-[#0B5A96] px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-white">
                  <div>
                    <div className="font-[Manrope] font-bold text-lg">Example Pool Care Co.</div>
                    <div className="text-xs text-white/75">service@example-poolcare.com · (555) 010-2040</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold tracking-wider text-white/80">SAMPLE REPORT</div>
                    <div className="font-[JetBrains_Mono] text-sm text-[#5CE1FF]">PL-2026-SAMPLE</div>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#B7DDF0] text-sm">
                    <div>
                      <div className="text-xs text-[#3A5D7A]">Customer & Pool</div>
                      <div className="font-semibold text-[#0B253A] mt-0.5">Sample Homeowner — Backyard Pool</div>
                      <div className="text-[#3A5D7A] text-xs mt-0.5">In-ground · Saltwater · 18,000 gal</div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-xs text-[#3A5D7A]">Visit</div>
                      <div className="font-semibold text-[#0B253A] mt-0.5 tabular-nums">Dec 18, 2026 · 09:15 AM</div>
                      <div className="text-[#3A5D7A] text-xs mt-0.5">Routine maintenance</div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[#0B253A] mb-3">Water test readings (recorded values only)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'pH', val: '7.4' },
                        { label: 'Free chlorine', val: '2.5 ppm' },
                        { label: 'Total alkalinity', val: '100 ppm' },
                        { label: 'Salt', val: '3,200 ppm' },
                      ].map((r) => (
                        <div key={r.label} className="bg-[#DCF2FC]/80 border border-[#9FD0E8] rounded-lg px-3.5 py-2.5">
                          <div className="text-xs text-[#3A5D7A]">{r.label}</div>
                          <div className="font-[JetBrains_Mono] text-sm font-semibold text-[#0B253A] tabular-nums mt-0.5">
                            {r.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                    <div>
                      <div className="text-xs font-semibold text-[#0B253A] mb-2">Tasks completed</div>
                      <ul className="space-y-1.5 text-[#0F2942]">
                        {['Skimming surface', 'Emptying skimmer baskets', 'Cleaning pump basket', 'Water testing'].map((t) => (
                          <li key={t} className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-[#128759] shrink-0" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#0B253A] mb-2">Notes</div>
                      <p className="text-xs leading-relaxed text-[#3A5D7A]">
                        Water clarity is clear. Filter pressure steady at 14 psi. Pump basket cleared of oak leaves.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'dashboard' && (
              <div className="max-w-4xl mx-auto bg-[#F4FBFF] rounded-xl border border-[#9FD0E8] p-6 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#B7DDF0]">
                  <div>
                    <div className="text-xs text-[#3A5D7A]">Illustrative dashboard layout (live accounts display your real database counts)</div>
                    <h3 className="text-lg font-bold text-[#0B253A]">Operations overview</h3>
                  </div>
                  <span className="text-xs font-semibold text-[#0B6FC2]">Trial: up to 5 pools</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Customers', val: '24' },
                    { label: 'Active pools', val: '28' },
                    { label: 'Visits this month', val: '62' },
                    { label: 'Reports generated', val: '59' },
                  ].map((s) => (
                    <div key={s.label} className="border border-[#9FD0E8] rounded-lg p-4 bg-[#DCF2FC]/70">
                      <div className="text-xs text-[#3A5D7A]">{s.label}</div>
                      <div className="font-[JetBrains_Mono] text-2xl font-bold text-[#0B253A] tabular-nums mt-1">{s.val}</div>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-[#B7DDF0] text-xs text-[#3A5D7A]">
                        <th className="pb-2 font-medium">Customer</th>
                        <th className="pb-2 font-medium">Pool</th>
                        <th className="pb-2 font-medium">Visit date</th>
                        <th className="pb-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C7E5F5]">
                      {[
                        { c: 'Sample Account A', p: 'Main Backyard Pool', d: 'Dec 18, 2026', s: 'Completed' },
                        { c: 'Sample Account B', p: 'Courtyard Lap Pool', d: 'Dec 17, 2026', s: 'Completed' },
                        { c: 'Sample Account C', p: 'Terrace Spa & Pool', d: 'Dec 16, 2026', s: 'Draft' },
                      ].map((row) => (
                        <tr key={row.c} className="h-11">
                          <td className="font-medium text-[#0B253A]">{row.c}</td>
                          <td className="text-[#3A5D7A]">{row.p}</td>
                          <td className="text-[#3A5D7A] tabular-nums">{row.d}</td>
                          <td className={row.s === 'Completed' ? 'text-[#128759] font-medium' : 'text-[#C48200] font-medium'}>
                            {row.s}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previewTab === 'mobile' && (
              <div className="max-w-sm mx-auto bg-[#F4FBFF] rounded-2xl border border-[#9FD0E8] p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#B7DDF0] pb-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0B253A]">
                    <Smartphone className="w-4 h-4 text-[#0B6FC2]" />
                    <span>New Service Visit</span>
                  </div>
                  <span className="text-xs text-[#3A5D7A]">Sample view</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="text-[#3A5D7A]">Pool</div>
                  <div className="px-3 py-2.5 rounded-lg border border-[#9FD0E8] bg-[#DCF2FC]/80 font-medium text-[#0B253A]">
                    Sample Backyard Pool · Saltwater
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="px-3 py-2 rounded-lg border border-[#9FD0E8] bg-[#E8F6FE]">
                    <div className="text-[#3A5D7A]">pH</div>
                    <div className="font-[JetBrains_Mono] text-sm font-semibold text-[#0B253A] tabular-nums mt-0.5">7.4</div>
                  </div>
                  <div className="px-3 py-2 rounded-lg border border-[#9FD0E8] bg-[#E8F6FE]">
                    <div className="text-[#3A5D7A]">Free chlorine</div>
                    <div className="font-[JetBrains_Mono] text-sm font-semibold text-[#0B253A] tabular-nums mt-0.5">2.5 ppm</div>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  {['Skimming', 'Vacuuming', 'Emptying skimmer baskets'].map((task) => (
                    <div key={task} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#DCF2FC]/80">
                      <Check className="w-3.5 h-3.5 text-[#128759]" />
                      <span className="text-[#0F2942] font-medium">{task}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-1 flex gap-2">
                  <div className="flex-1 text-center py-2.5 rounded-lg border border-[#9FD0E8] bg-[#EBF8FF] text-xs font-semibold text-[#0B253A]">
                    Save draft
                  </div>
                  <div className="flex-1 text-center py-2.5 rounded-lg bg-[#0B6FC2] text-xs font-semibold text-white">
                    Complete visit
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Asymmetric Features + Photography */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B253A]">
              Everything Needed for Reliable Service Reporting
            </h2>
            <p className="mt-3 text-base text-[#2D526E]">
              Designed specifically for operators servicing 20 to 100 pools who want clear documentation without bloated software.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="sky-card rounded-xl border p-6">
                    <Icon className="w-5 h-5 text-[#0B6FC2]" />
                    <h3 className="mt-3.5 text-base font-bold text-[#0B253A]">{feat.title}</h3>
                    <p className="mt-2 text-sm text-[#355A76] leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
            <div className="lg:col-span-5 grid grid-rows-2 gap-6">
              <div className="rounded-xl overflow-hidden border border-[#8FC7E5] bg-[#0B253A] min-h-[220px] shadow-sm">
                <img
                  src={TESTING_IMG}
                  alt="Water chemistry comparator vial tested beside clear pool water"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="rounded-xl overflow-hidden border border-[#8FC7E5] bg-[#0B253A] min-h-[220px] shadow-sm">
                <img
                  src={EQUIPMENT_IMG}
                  alt="Serviced residential pool pump and cartridge filter equipment pad"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 lg:py-24 water-wave-band border-y border-[#9FD0E8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B253A]">
              Three Steps From Poolside to Sent Report
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Select the pool', desc: 'Pick the customer and pool from your route list in two taps — on phone, tablet, or desktop.' },
              { step: '02', title: 'Record readings and work', desc: 'Enter only the water measurements you took, check off tasks, log chemicals, and attach photos.' },
              { step: '03', title: 'Generate and send', desc: 'Create a customer-ready PDF report with a unique reference or share an expiring private link.' },
            ].map((s) => (
              <div key={s.step} className="pt-6 border-t-2 border-[#0B6FC2]">
                <div className="font-[JetBrains_Mono] text-sm font-semibold text-[#0B6FC2]">{s.step}</div>
                <h3 className="mt-2 text-xl font-bold text-[#0B253A]">{s.title}</h3>
                <p className="mt-2.5 text-sm text-[#2D526E] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Free Tools Section */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B253A]">
              Free Pool Service Tools
            </h2>
            <p className="mt-3 text-base text-[#2D526E]">
              Use our standalone templates, logs, and pool volume calculator right in your browser — no account required.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FREE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group sky-card rounded-xl border hover:border-[#0B6FC2] p-6 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <Icon className="w-5 h-5 text-[#0B6FC2]" />
                    <h3 className="mt-4 text-base font-bold text-[#0B253A] group-hover:text-[#0B6FC2] transition-colors">
                      {tool.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#355A76] leading-relaxed">{tool.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6FC2]">
                    Open tool
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Example Testimonial Placeholders (Explicitly labelled) */}
      <section className="py-16 water-wave-band border-t border-[#9FD0E8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
            <h2 className="text-2xl font-bold text-[#0B253A]">Customer Feedback</h2>
            <span className="text-xs text-[#355A76]">
              Example placeholders shown during pre-launch — replace with verified customer quotes after onboarding.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                quote: '[Placeholder quote] Describe how fast the technician documents a visit and sends a clear PDF from their phone.',
                author: 'Example Technician A',
                role: 'Independent Operator · Sample Entry',
              },
              {
                quote: '[Placeholder quote] Highlight how homeowners respond to seeing recorded readings and clean before/after photos.',
                author: 'Example Business B',
                role: '2-Person Pool Service · Sample Entry',
              },
              {
                quote: '[Placeholder quote] Share how replacing paper door hangers simplified tracking historical water chemistry.',
                author: 'Example Operator C',
                role: 'Residential Pool Route · Sample Entry',
              },
            ].map((t) => (
              <div key={t.author} className="rounded-xl border border-dashed border-[#7DBBE0] bg-[#E8F6FE]/75 p-6">
                <p className="text-sm text-[#355A76] leading-relaxed italic">{t.quote}</p>
                <div className="mt-5 pt-4 border-t border-[#A9D6EC]">
                  <div className="text-sm font-semibold text-[#0B253A]">{t.author}</div>
                  <div className="text-xs text-[#355A76]">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="relative bg-gradient-to-r from-[#0B3C68] via-[#0B62A4] to-[#0B3C68] text-white overflow-hidden">
        <img
          src={LAP_IMG}
          alt="Clean rectangular outdoor lap pool at morning light"
          className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity"
          referrerPolicy="no-referrer"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
            Make Every Pool Visit Look Professional.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-xl mx-auto">
            Start a 14-day free trial for up to 5 active pools. No credit card required.
          </p>
          <div className="mt-8">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-[#0B253A] bg-[#E8F7FF] hover:bg-white rounded-lg transition-colors shadow-sm"
            >
              Start Your Free Trial
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
