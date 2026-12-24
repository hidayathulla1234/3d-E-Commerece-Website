import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Plus, Upload } from 'lucide-react';
import {
  adjustAdminInventory,
  attachAdminProductImage,
  fetchAdminInventory,
  fetchAllAdminCategories,
  fetchAllAdminProducts,
  signCloudinaryUpload,
  upsertAdminCategory,
  upsertAdminProduct,
} from '@/lib/api/admin';
import { formatDate, formatINR } from '@/lib/format';
import type { Category, Product } from '@/types/domain';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function AdminProductsView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadHint, setUploadHint] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    sku: '',
    category_id: '',
    short_description: '',
    description: '',
    priceRupees: '9990',
    stock_qty: '10',
    weight_slab: '500g_1kg' as 'under_500g' | '500g_1kg' | '1kg_2kg',
    model_glb_url: '',
    imageUrl: '',
    is_active: true,
    is_featured: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        fetchAllAdminProducts(),
        fetchAllAdminCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setUploadHint(null);
    setForm({
      name: '',
      slug: '',
      sku: `ATL-NEW-${Math.floor(100 + Math.random() * 900)}`,
      category_id: categories[0]?.id ?? '',
      short_description: '',
      description: '',
      priceRupees: '9990',
      stock_qty: '10',
      weight_slab: '500g_1kg',
      model_glb_url: '',
      imageUrl: '',
      is_active: true,
      is_featured: false,
    });
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setUploadHint(null);
    setForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category_id: p.category_id,
      short_description: p.short_description,
      description: p.description,
      priceRupees: String(Math.round(p.price_paise / 100)),
      stock_qty: String(p.stock_qty),
      weight_slab: p.weight_slab ?? '500g_1kg',
      model_glb_url: p.model_glb_url ?? '',
      imageUrl: '',
      is_active: p.is_active,
      is_featured: p.is_featured,
    });
    setDialogOpen(true);
  };

  const handleCloudinaryFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadHint(null);
    try {
      const sig = await signCloudinaryUpload('atelier/products');
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sig.apiKey);
      fd.append('timestamp', String(sig.timestamp));
      fd.append('folder', sig.folder);
      fd.append('signature', sig.signature);

      const upRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        { method: 'POST', body: fd },
      );
      const upJson = (await upRes.json()) as { secure_url?: string; error?: { message?: string } };
      if (!upRes.ok || !upJson.secure_url) {
        throw new Error(upJson.error?.message || 'Cloudinary upload failed.');
      }
      setForm((s) => ({ ...s, imageUrl: upJson.secure_url || '' }));
      setUploadHint('Uploaded to Cloudinary.');
    } catch (err) {
      setUploadHint(err instanceof Error ? err.message : 'Upload unavailable.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const slug =
        form.slug.trim() ||
        form.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      const saved = await upsertAdminProduct({
        ...(editing ? { id: editing.id } : {}),
        name: form.name.trim(),
        slug,
        sku: form.sku.trim(),
        category_id: form.category_id,
        short_description: form.short_description.trim(),
        description: form.description.trim(),
        price_paise: Math.max(0, Math.round(Number(form.priceRupees || '0') * 100)),
        stock_qty: Math.max(0, Math.floor(Number(form.stock_qty || '0'))),
        weight_slab: form.weight_slab,
        model_glb_url: form.model_glb_url.trim() || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
      });

      if (form.imageUrl.trim()) {
        await attachAdminProductImage({
          product_id: saved.id,
          url: form.imageUrl.trim(),
          alt_text: saved.name,
          is_primary: true,
        });
      }

      setDialogOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-[-0.025em]">Products ({products.length})</h2>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-border bg-surface">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle/50 text-xs text-tertiary">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                  <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">{p.sku}</td>
                  <td className="px-4 py-3 tabular-nums">{formatINR(p.price_paise)}</td>
                  <td className="px-4 py-3 tabular-nums">{p.stock_qty - p.reserved_qty}</td>
                  <td className="px-4 py-3">
                    <Badge variant={p.is_active ? 'success' : 'secondary'}>
                      {p.is_active ? 'Active' : 'Archived'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Product' : 'New Product'}</DialogTitle>
            <DialogDescription>
              Saved directly to Supabase using your server-verified admin role.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="mt-3 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="adm-p-name">Name</Label>
                <Input
                  id="adm-p-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-p-sku">SKU</Label>
                <Input
                  id="adm-p-sku"
                  required
                  value={form.sku}
                  onChange={(e) => setForm((s) => ({ ...s, sku: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="adm-p-cat">Category</Label>
                <select
                  id="adm-p-cat"
                  value={form.category_id}
                  onChange={(e) => setForm((s) => ({ ...s, category_id: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-p-price">Price (₹)</Label>
                <Input
                  id="adm-p-price"
                  type="number"
                  min={0}
                  required
                  value={form.priceRupees}
                  onChange={(e) => setForm((s) => ({ ...s, priceRupees: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-p-stock">Stock Qty</Label>
                <Input
                  id="adm-p-stock"
                  type="number"
                  min={0}
                  required
                  value={form.stock_qty}
                  onChange={(e) => setForm((s) => ({ ...s, stock_qty: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="adm-p-short">Short description</Label>
              <Input
                id="adm-p-short"
                value={form.short_description}
                onChange={(e) => setForm((s) => ({ ...s, short_description: e.target.value }))}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="adm-p-desc">Description</Label>
              <Textarea
                id="adm-p-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="adm-p-slab">Weight Slab</Label>
                <select
                  id="adm-p-slab"
                  value={form.weight_slab}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      weight_slab: e.target.value as 'under_500g' | '500g_1kg' | '1kg_2kg',
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                >
                  <option value="under_500g">Under 500g</option>
                  <option value="500g_1kg">500g – 1kg</option>
                  <option value="1kg_2kg">1kg – 2kg</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-p-glb">3D .glb URL (optional)</Label>
                <Input
                  id="adm-p-glb"
                  placeholder="/models/SheenChair.glb"
                  value={form.model_glb_url}
                  onChange={(e) => setForm((s) => ({ ...s, model_glb_url: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adm-p-img">Primary Image URL / Cloudinary Upload</Label>
              <div className="flex gap-2">
                <Input
                  id="adm-p-img"
                  placeholder="https://res.cloudinary.com/..."
                  value={form.imageUrl}
                  onChange={(e) => setForm((s) => ({ ...s, imageUrl: e.target.value }))}
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-medium hover:bg-surface-subtle">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading…' : 'Upload'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleCloudinaryFile} />
                </label>
              </div>
              {uploadHint && <p className="text-[11px] text-muted-foreground">{uploadHint}</p>}
            </div>

            <div className="flex gap-5 pt-1 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((s) => ({ ...s, is_active: e.target.checked }))}
                />
                Active
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm((s) => ({ ...s, is_featured: e.target.checked }))}
                />
                Featured
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Product
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminCategoriesView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setCategories(await fetchAllAdminCategories());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      await upsertAdminCategory({
        name: name.trim(),
        slug,
        description: description.trim(),
        sort_order: categories.length + 1,
        is_active: true,
      });
      setName('');
      setDescription('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Categories</h2>

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-4 space-y-1">
          <Label htmlFor="cat-new-name">New category</Label>
          <Input
            id="cat-new-name"
            placeholder="Sculptural Audio"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="sm:col-span-6 space-y-1">
          <Label htmlFor="cat-new-desc">Description</Label>
          <Input
            id="cat-new-desc"
            placeholder="Minimalist speakers and acoustic objects"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" className="w-full" disabled={saving}>
            Add
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card"
            >
              <div>
                <h3 className="font-semibold text-foreground">{cat.name}</h3>
                <p className="text-xs text-tertiary">/{cat.slug}</p>
                <p className="mt-1.5 text-xs text-muted-foreground">{cat.description}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void upsertAdminCategory({
                    id: cat.id,
                    name: cat.name,
                    slug: cat.slug,
                    is_active: !cat.is_active,
                  }).then(load)
                }
              >
                {cat.is_active ? 'Active' : 'Hidden'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminInventoryView() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchAdminInventory>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deltaByProduct, setDeltaByProduct] = useState<Record<string, string>>({});
  const [noteByProduct, setNoteByProduct] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      setData(await fetchAdminInventory());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdjust = async (productId: string) => {
    const delta = Number(deltaByProduct[productId] || '0');
    const note = (noteByProduct[productId] || 'Admin stock restock').trim();
    if (!Number.isInteger(delta) || delta === 0) return;

    setError(null);
    try {
      await adjustAdminInventory({ productId, variantId: null, deltaQty: delta, note });
      setDeltaByProduct((s) => ({ ...s, [productId]: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adjustment failed.');
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Inventory &amp; Audit Log</h2>
      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}
      {loading || !data ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle/50 text-xs text-tertiary">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Stock / Reserved</th>
                  <th className="px-4 py-3">Adjust (±) &amp; Audit Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-tertiary tabular-nums">{p.sku}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {p.stock_qty} total / {p.reserved_qty} reserved
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          type="number"
                          placeholder="+5"
                          className="h-8 w-20 text-xs"
                          value={deltaByProduct[p.id] ?? ''}
                          onChange={(e) =>
                            setDeltaByProduct((s) => ({ ...s, [p.id]: e.target.value }))
                          }
                        />
                        <Input
                          placeholder="Reason / PO #"
                          className="h-8 w-40 text-xs"
                          value={noteByProduct[p.id] ?? ''}
                          onChange={(e) =>
                            setNoteByProduct((s) => ({ ...s, [p.id]: e.target.value }))
                          }
                        />
                        <Button size="sm" variant="outline" onClick={() => void handleAdjust(p.id)}>
                          Apply
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Recent Stock Movements</h3>
            {data.movements.length === 0 ? (
              <p className="text-xs text-muted-foreground">No inventory movements recorded yet.</p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {data.movements.slice(0, 15).map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2">
                    <div>
                      <span className="font-medium capitalize text-foreground">
                        {m.reason.replace(/_/g, ' ')}
                      </span>{' '}
                      <span className="text-muted-foreground">· {m.note}</span>
                    </div>
                    <span className="tabular-nums text-tertiary">
                      {m.delta_qty > 0 ? `+${m.delta_qty}` : m.delta_qty} · {formatDate(m.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
