import { AuthProvider } from './components/AuthContext.tsx';
import { RouterProvider, useRouter } from './components/RouterContext.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { HomePage } from './components/HomePage.tsx';
import {
  AboutPage,
  BlogArticlePage,
  BlogListPage,
  ContactPage,
  FeaturesPage,
  HowItWorksPage,
  PricingPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
} from './components/MarketingPages.tsx';
import {
  MaintenanceLogTool,
  ReportTemplateTool,
  VolumeCalculatorTool,
  WaterTestingLogTool,
} from './components/FreeTools.tsx';
import { AuthPage } from './components/AuthPages.tsx';
import { SharedReportPage } from './components/SharedReportPage.tsx';
import { AppShell } from './components/AppShell.tsx';
import { DashboardHome } from './components/DashboardHome.tsx';
import { CustomersModule } from './components/CustomersModule.tsx';
import { PoolsModule } from './components/PoolsModule.tsx';
import { VisitEditor, VisitsList } from './components/VisitsModule.tsx';
import { ReportsModule } from './components/ReportsModule.tsx';
import { SettingsModule } from './components/SettingsModule.tsx';
import { WaterBubbles } from './components/WaterBubbles.tsx';

function AppRoutes() {
  const { path } = useRouter();

  // Public customer shared report viewer (token-gated, unauthenticated)
  if (path.startsWith('/report/')) {
    const token = path.slice('/report/'.length).split('/')[0];
    return <SharedReportPage token={token} />;
  }

  // Protected SaaS dashboard routes
  if (path === '/app' || path.startsWith('/app/')) {
    let view = <DashboardHome />;
    if (path === '/app/customers') {
      view = <CustomersModule />;
    } else if (path === '/app/pools') {
      view = <PoolsModule />;
    } else if (path === '/app/visits') {
      view = <VisitsList />;
    } else if (path === '/app/visits/new') {
      view = <VisitEditor />;
    } else if (/^\/app\/visits\/\d+$/.test(path)) {
      const id = Number(path.split('/').pop());
      view = <VisitEditor visitId={id} />;
    } else if (path === '/app/reports') {
      view = <ReportsModule />;
    } else if (path === '/app/settings') {
      view = <SettingsModule initialTab="profile" />;
    } else if (path === '/app/subscription') {
      view = <SettingsModule initialTab="subscription" />;
    }
    return <AppShell>{view}</AppShell>;
  }

  // Public marketing, auth & free SEO tools
  let page = <HomePage />;
  if (path === '/features') page = <FeaturesPage />;
  else if (path === '/how-it-works') page = <HowItWorksPage />;
  else if (path === '/pricing') page = <PricingPage />;
  else if (path === '/about') page = <AboutPage />;
  else if (path === '/contact') page = <ContactPage />;
  else if (path === '/blog') page = <BlogListPage />;
  else if (path.startsWith('/blog/')) page = <BlogArticlePage slug={path.slice('/blog/'.length)} />;
  else if (path === '/privacy') page = <PrivacyPolicyPage />;
  else if (path === '/terms') page = <TermsOfServicePage />;
  else if (path === '/pool-service-report-template') page = <ReportTemplateTool />;
  else if (path === '/pool-maintenance-log') page = <MaintenanceLogTool />;
  else if (path === '/pool-water-testing-log') page = <WaterTestingLogTool />;
  else if (path === '/pool-volume-calculator') page = <VolumeCalculatorTool />;
  else if (path === '/login') page = <AuthPage mode="login" />;
  else if (path === '/register') page = <AuthPage mode="register" />;

  return <PublicLayout>{page}</PublicLayout>;
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <WaterBubbles />
        <div className="relative z-10">
          <AppRoutes />
        </div>
      </AuthProvider>
    </RouterProvider>
  );
}
