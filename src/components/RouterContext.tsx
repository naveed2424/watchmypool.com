import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface RouterContextValue {
  path: string;
  search: string;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  path: '/',
  search: '',
  navigate: () => {},
});

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

function appPath(pathname: string) {
  if (!BASE_PATH) return pathname || '/';
  if (pathname === BASE_PATH || pathname === `${BASE_PATH}/`) return '/';
  return pathname.startsWith(`${BASE_PATH}/`) ? pathname.slice(BASE_PATH.length) : pathname;
}

function sitePath(pathname: string) {
  return `${BASE_PATH}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

const SEO_MAP: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'watchmypool.com — Pool Service Reporting Software',
    description: 'Record water readings, document maintenance work, and send professional PDF pool service reports in under 60 seconds.',
  },
  '/features': {
    title: 'Features — watchmypool.com Service Reporting Software',
    description: 'Customer records, water testing logs, photo attachments, service history charts, and branded PDF reports built for small pool businesses.',
  },
  '/pricing': {
    title: 'Pricing — watchmypool.com | Simple Plans for Pool Technicians',
    description: 'Start with a 14-day free trial for up to 5 pools. Solo at $9.90/month and Pro at $19.90/month in USD, GBP, EUR, or AUD.',
  },
  '/how-it-works': {
    title: 'How It Works — watchmypool.com',
    description: 'Select the pool, record readings and completed work, and generate a customer-ready PDF report in less than 60 seconds.',
  },
  '/pool-service-report-template': {
    title: 'Free Pool Service Report Template | watchmypool.com',
    description: 'Generate and print a clean pool service report template online for free. No sign-up required.',
  },
  '/pool-maintenance-log': {
    title: 'Free Pool Maintenance Log & Weekly Checklist | watchmypool.com',
    description: 'Track weekly pool skimming, brushing, basket emptying, and filter checks with our printable maintenance log.',
  },
  '/pool-water-testing-log': {
    title: 'Free Pool Water Testing Log | watchmypool.com',
    description: 'Record chronological pH, free chlorine, alkalinity, calcium hardness, and salt measurements and export a CSV or printable log.',
  },
  '/pool-volume-calculator': {
    title: 'Pool Volume Calculator (Gallons & Litres) | watchmypool.com',
    description: 'Estimate rectangular, circular, oval, and custom swimming pool volume in both US gallons and litres with clear formulas.',
  },
  '/about': {
    title: 'About — watchmypool.com',
    description: 'Why we built focused, reliable pool service reporting software for independent technicians and small maintenance teams.',
  },
  '/contact': {
    title: 'Contact — watchmypool.com Support',
    description: 'Get in touch with the watchmypool.com team with questions about reporting, free templates, or subscriptions.',
  },
  '/blog': {
    title: 'Blog — Pool Service Reporting Guides | watchmypool.com',
    description: 'Practical guides on documenting pool visits, digital maintenance logs, and clear customer water testing records.',
  },
  '/privacy': {
    title: 'Privacy Policy — watchmypool.com',
    description: 'How watchmypool.com handles customer records, water logs, uploaded photos, data exports, and account deletion.',
  },
  '/terms': {
    title: 'Terms of Service — watchmypool.com',
    description: 'Terms governing use of watchmypool.com.',
  },
  '/login': {
    title: 'Sign In — watchmypool.com',
    description: 'Access your watchmypool.com dashboard, customers, pools, and service reports.',
  },
  '/register': {
    title: 'Start Free Trial — watchmypool.com',
    description: 'Create your watchmypool.com account and start your 14-day free trial with up to 5 active pools.',
  },
};

export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(() => ({
    path: appPath(window.location.pathname),
    search: window.location.search || '',
  }));

  useEffect(() => {
    const onPop = () => {
      setLocation({
        path: appPath(window.location.pathname),
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const meta = SEO_MAP[location.path] || (location.path.startsWith('/app')
      ? { title: 'Dashboard — watchmypool.com', description: 'watchmypool.com service reporting workspace.' }
      : { title: 'watchmypool.com — Pool Service Reporting Software', description: 'Every pool visit. Properly documented.' });

    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', meta.description);

    // Lightweight privacy-conscious page view tracking for public routes
    if (!location.path.startsWith('/app') && !location.path.startsWith('/report/')) {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventName: 'page_view', path: location.path }),
      }).catch(() => {});
    }
  }, [location.path]);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const url = new URL(to, window.location.origin);
    const pathname = appPath(url.pathname);
    if (opts?.replace) {
      window.history.replaceState({}, '', sitePath(pathname) + url.search);
    } else {
      window.history.pushState({}, '', sitePath(pathname) + url.search);
    }
    setLocation({ path: pathname, search: url.search || '' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <RouterContext.Provider value={{ path: location.path, search: location.search, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

export function Link({
  to,
  children,
  className = '',
  onClick,
}: {
  to: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const { navigate } = useRouter();
  const href = sitePath(to);
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        if (onClick) onClick();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
