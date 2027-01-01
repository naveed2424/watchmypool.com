import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useRouter } from './RouterContext.tsx';
import { useAuth } from './AuthContext.tsx';
import { PRODUCT_DOMAIN, PRODUCT_NAME } from '../lib/constants.ts';

export function BrandMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#0B253A" />
      <path
        d="M5.5 16.2C7.4 14.6 9.3 14.6 11.2 16.2C13.1 17.8 15 17.8 16.9 16.2C18.8 14.6 20.7 14.6 22.5 16.2"
        stroke="#35B6E8"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M5.5 11.6C7.4 10 9.3 10 11.2 11.6C13.1 13.2 15 13.2 16.9 11.6C18.8 10 20.7 10 22.5 11.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_LINKS = [
  { label: 'Features', to: '/features' },
  { label: 'How it works', to: '/how-it-works' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Free templates', to: '/pool-service-report-template' },
  { label: 'Blog', to: '/blog' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const { path } = useRouter();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col text-[#0F2942]">
      <header className="sticky top-0 z-40 bg-[#DFF2FC]/88 backdrop-blur-md border-b border-[#9FD0E8] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-[Manrope] text-lg font-extrabold tracking-tight text-[#0B253A] whitespace-nowrap shrink-0"
          >
            <BrandMark className="w-7 h-7" />
            <span>{PRODUCT_NAME}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#2F5370]">
            {NAV_LINKS.map((item) => {
              const active = path === item.to || (item.to === '/blog' && path.startsWith('/blog/'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#0B253A] ${
                    active ? 'text-[#0B6FC2] font-semibold' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <Link
                to="/app"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B6FC2] hover:bg-[#08589B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-[#0B253A] hover:text-[#0B6FC2] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B6FC2] hover:bg-[#08589B] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Start free trial
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-[#0B253A] hover:bg-[#C7E9FA] transition-colors"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#9FD0E8] bg-[#E3F5FE]/95 px-4 py-4 space-y-2 backdrop-blur-md">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#0B253A] hover:text-[#0B6FC2]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-[#9FD0E8] flex flex-col gap-2.5">
              {user ? (
                <Link
                  to="/app"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#0B6FC2] rounded-lg"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 text-sm font-semibold text-[#0B253A] bg-[#F0FAFF] border border-[#9FD0E8] rounded-lg"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#0B6FC2] rounded-lg"
                  >
                    Start free trial
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <div className="relative leading-none overflow-hidden no-print -mb-px" aria-hidden="true">
        <svg viewBox="0 0 1440 72" fill="none" preserveAspectRatio="none" className="w-full h-12 sm:h-16 block">
          <path
            d="M0 32 C180 72, 360 0, 540 30 C720 60, 900 4, 1080 34 C1260 64, 1380 24, 1440 18 L1440 72 L0 72 Z"
            fill="#145889"
            fillOpacity="0.45"
          />
          <path
            d="M0 44 C220 12, 420 74, 660 40 C900 6, 1140 68, 1440 30 L1440 72 L0 72 Z"
            fill="#0B253A"
          />
        </svg>
      </div>

      <footer className="bg-[#0B253A] text-white/85 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-[Manrope] text-lg font-extrabold text-white">
              <BrandMark className="w-6 h-6" />
              <span>{PRODUCT_NAME}</span>
            </div>
            <p className="text-sm leading-relaxed text-white/75 max-w-xs">
              Every pool visit. Properly documented. Built for independent pool technicians and small service businesses.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Product</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/features" className="hover:text-white transition-colors">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">How it works</Link></li>
              <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Start free trial</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Free tools</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/pool-service-report-template" className="hover:text-white transition-colors">Service report template</Link></li>
              <li><Link to="/pool-maintenance-log" className="hover:text-white transition-colors">Pool maintenance log</Link></li>
              <li><Link to="/pool-water-testing-log" className="hover:text-white transition-colors">Water testing log</Link></li>
              <li><Link to="/pool-volume-calculator" className="hover:text-white transition-colors">Pool volume calculator</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Company & legal</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
              <li><Link to="/blog" className="hover:text-white transition-colors">Blog</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of service</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
            <span>© {new Date().getFullYear()} {PRODUCT_DOMAIN}. All rights reserved.</span>
            <span>United States · Australia · United Kingdom · Canada · Europe</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
