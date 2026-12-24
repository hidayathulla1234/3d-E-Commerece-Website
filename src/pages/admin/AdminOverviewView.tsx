import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Download, Loader2, Package, TrendingUp, Users } from 'lucide-react';
import { fetchAdminAnalytics, type AdminAnalyticsResponse } from '@/lib/api/admin';
import { formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function AdminOverviewView() {
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadCsv = () => {
    if (!data) return;
    const rows = [
      ['Date', 'Revenue (INR)', 'Paid Orders'],
      ...data.dailySeries.map((d) => [d.date, String(d.revenueRupees), String(d.orders)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atelier-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-border bg-surface">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-danger-subtle p-6 text-sm text-danger">
        {error || 'Analytics unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
          Store Overview
        </h2>
        <Button variant="outline" size="sm" onClick={handleDownloadCsv}>
          <Download className="h-3.5 w-3.5" />
          Export CSV Report
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Revenue',
            value: formatINR(data.kpis.totalRevenuePaise),
            icon: TrendingUp,
            sub: `${data.kpis.paidOrdersCount} paid orders`,
          },
          {
            label: 'All Orders',
            value: String(data.kpis.totalOrdersCount),
            icon: Package,
            sub: `${data.kpis.paidOrdersCount} confirmed`,
          },
          {
            label: 'Customers',
            value: String(data.kpis.customerCount),
            icon: Users,
            sub: 'Registered accounts',
          },
          {
            label: 'Low Stock Alerts',
            value: String(data.kpis.lowStockCount),
            icon: AlertTriangle,
            sub: 'At or below threshold',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-tertiary" />
              </div>
              <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
                {kpi.value}
              </p>
              <p className="text-[11px] text-tertiary">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-foreground">14-Day Revenue (INR)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenueRupees"
                  stroke="#0071e3"
                  fill="#0071e3"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Daily Paid Orders</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#1d1d1f" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Low Stock Items</h3>
        {data.lowStockProducts.length === 0 ? (
          <p className="text-xs text-muted-foreground">All active products are healthy.</p>
        ) : (
          <div className="divide-y divide-border text-sm">
            {data.lowStockProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-foreground">{p.name}</p>
                  <p className="text-xs text-tertiary tabular-nums">{p.sku}</p>
                </div>
                <Badge variant="warning">
                  {p.stock_qty - p.reserved_qty} available (threshold {p.low_stock_threshold})
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
