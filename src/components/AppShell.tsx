import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  ClipboardList,
  CreditCard,
  Droplets,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Link, useRouter } from './RouterContext.tsx';
import { useAuth } from './AuthContext.tsx';
import { BrandMark } from './PublicLayout.tsx';
import { authFetch } from '../lib/firebase.ts';
import type { NotificationItem } from '../types.ts';
import { PRODUCT_NAME } from '../lib/constants.ts';

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/app/customers', label: 'Customers', icon: Users },
  { to: '/app/pools', label: 'Pools', icon: Droplets },
  { to: '/app/visits', label: 'Service Visits', icon: ClipboardList },
  { to: '/app/reports', label: 'Reports', icon: FileText },
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/app/subscription', label: 'Subscription', icon: CreditCard },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { path, navigate } = useRouter();
  const { user, profile, subscription, loading, signOutUser } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    authFetch('/api/notifications')
      .then((r) => (r.ok ? r.json() : { notifications: [] }))
      .then((d) => setNotifications(d.notifications ?? []))
      .catch(() => {});
  }, [user, path]);

  const markRead = async (id: number) => {
    try {
      await authFetch(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
    } catch {
      // ignore
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md h-40 bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] animate-pulse" />
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const isActive = (item: (typeof NAV_ITEMS)[number]) =>
    item.exact ? path === item.to : path === item.to || path.startsWith(`${item.to}/`);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#E0F3FD]/88 backdrop-blur-md border-r border-[#9FD0E8]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#9FD0E8]">
        <Link to="/app" className="flex items-center gap-2.5 font-[Manrope] font-extrabold text-[#102A43] text-base whitespace-nowrap">
          <BrandMark className="w-6 h-6" />
          <span>{PRODUCT_NAME}</span>
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 text-[#62758A]"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#147DCE]/10 text-[#147DCE] font-semibold'
                  : 'text-[#62758A] hover:text-[#102A43] hover:bg-[#D3EEFC]/75'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#9FD0E8] space-y-3">
        <div className="text-xs text-[#62758A]">
          <div className="font-semibold text-[#102A43] truncate">
            {profile?.companyName || profile?.fullName || user.email}
          </div>
          <div className="truncate">{user.email}</div>
          <div className="mt-1.5 text-[11px] text-[#147DCE] font-medium capitalize">
            {subscription?.plan || 'trial'} plan · up to {subscription?.poolLimit ?? 5} pools
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOutUser();
            navigate('/');
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#62758A] hover:text-[#102A43] hover:bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-[#172B4D]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-72 max-w-[85vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-[#102A43]/40" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#EAF6FE]/90 border-b border-[#9FD0E8] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-[#102A43] hover:bg-[#D3EEFC]/75"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-[Manrope] font-bold text-sm sm:text-base text-[#102A43] truncate">
              {NAV_ITEMS.find(isActive)?.label || 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/app/visits/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Record visit</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-[#62758A] hover:text-[#102A43] hover:bg-[#D3EEFC]/75"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#147DCE]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] shadow-lg p-3 z-40">
                  <div className="px-2 pb-2 mb-2 border-b border-[#9FD0E8] text-xs font-bold text-[#102A43]">
                    Notifications
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#62758A] px-2 py-4">No notifications yet.</p>
                  ) : (
                    <ul className="max-h-64 overflow-y-auto space-y-1">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          onClick={() => markRead(n.id)}
                          className={`px-2.5 py-2 rounded-lg text-xs cursor-pointer ${
                            n.readAt ? 'text-[#62758A]' : 'bg-[#D3EEFC]/75 text-[#102A43]'
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#62758A]">{n.message}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
