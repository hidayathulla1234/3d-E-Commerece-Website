import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { fetchAdminShippingRates, updateAdminShippingRate } from '@/lib/api/admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AdminShippingView() {
  const [rates, setRates] = useState<
    Awaited<ReturnType<typeof fetchAdminShippingRates>>
  >([]);
  const [loading, setLoading] = useState(true);
  const [rateRupees, setRateRupees] = useState<Record<string, string>>({});
  const [freeAboveRupees, setFreeAboveRupees] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminShippingRates();
      setRates(data);
      const map: Record<string, string> = {};
      for (const r of data) {
        map[r.slab] = String(Math.round(r.rate_paise / 100));
      }
      setRateRupees(map);
      const firstThreshold = data[0]?.free_above_paise;
      setFreeAboveRupees(
        firstThreshold !== null && firstThreshold !== undefined
          ? String(Math.round(firstThreshold / 100))
          : '',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveAll = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const freePaise =
        freeAboveRupees.trim() === ''
          ? null
          : Math.max(0, Math.round(Number(freeAboveRupees) * 100));

      for (const r of rates) {
        const rateVal = Math.max(0, Math.round(Number(rateRupees[r.slab] || '0') * 100));
        await updateAdminShippingRate({
          slab: r.slab,
          rate_paise: rateVal,
          free_above_paise: freePaise,
        });
      }
      setNotice('Shipping rates & free-delivery threshold saved.');
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-[-0.025em]">
          Weight-Based Shipping Rates
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Checkout calculates shipping strictly on the server from each product&apos;s weight
          slab and these rates.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <form
          onSubmit={handleSaveAll}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {rates.map((r) => (
              <div key={r.slab} className="space-y-1.5">
                <Label htmlFor={`ship-${r.slab}`}>{r.label} (₹)</Label>
                <Input
                  id={`ship-${r.slab}`}
                  type="number"
                  min={0}
                  value={rateRupees[r.slab] ?? '0'}
                  onChange={(e) =>
                    setRateRupees((s) => ({ ...s, [r.slab]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="ship-free-above">Free delivery above (₹, optional)</Label>
            <Input
              id="ship-free-above"
              type="number"
              min={0}
              placeholder="1499 (leave blank to disable)"
              value={freeAboveRupees}
              onChange={(e) => setFreeAboveRupees(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Shipping Rates
            </Button>
            {notice && <span className="text-xs text-success">{notice}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
