import { RouteShellPage } from '@/components/common/RouteShellPage';

export function AdminDashboardPage() {
  return (
    <RouteShellPage
      title="Admin Dashboard"
      eyebrow="Operations · Admin Only"
      path="/admin"
      phaseLabel="Wired in Phase 6"
      noIndex
      description="Role-protected control center for revenue analytics, catalog & 3D assets, inventory logs, orders, customers, coupons, and reviews."
      plannedFeatures={[
        'Sales, revenue, order & customer Recharts + CSV reports',
        'Signed Cloudinary uploads & .glb model configuration',
        'Atomic inventory adjustments with audit history',
        'Server-side profiles.role === admin enforcement',
      ]}
    />
  );
}
