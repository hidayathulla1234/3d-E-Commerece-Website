import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Shield,
  Star,
  Trash2,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
  useUpdateAddress,
  useUpdateProfile,
} from '@/hooks/queries/useProfile';
import { addressSchema, profileSchema } from '@/lib/schemas/auth';
import type { Address } from '@/types/domain';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'IN',
  isDefault: false,
};

export function ProfilePage() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth();
  const updateProfileMutation = useUpdateProfile(user?.id);
  const addressesQuery = useAddresses(user?.id);
  const createAddressMutation = useCreateAddress(user?.id);
  const updateAddressMutation = useUpdateAddress(user?.id);
  const deleteAddressMutation = useDeleteAddress(user?.id);
  const setDefaultMutation = useSetDefaultAddress(user?.id);

  // Profile form state
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Address modal state
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [addrServerError, setAddrServerError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.full_name ?? '');
    setPhone(profile?.phone ?? '');
  }, [profile]);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    setProfileError(null);

    const parsed = profileSchema.safeParse({ fullName, phone });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        const key = String(i.path[0] ?? 'form');
        if (!next[key]) next[key] = i.message;
      });
      setProfileErrors(next);
      return;
    }

    setProfileErrors({});
    try {
      await updateProfileMutation.mutateAsync({
        full_name: parsed.data.fullName,
        phone: parsed.data.phone || null,
      });
      await refreshProfile();
      setProfileNotice('Profile saved.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const openNewAddress = () => {
    setEditingAddress(null);
    setAddrForm({
      ...EMPTY_ADDRESS,
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      isDefault: (addressesQuery.data?.length ?? 0) === 0,
    });
    setAddrErrors({});
    setAddrServerError(null);
    setAddressDialogOpen(true);
  };

  const openEditAddress = (addr: Address) => {
    setEditingAddress(addr);
    setAddrForm({
      label: addr.label,
      fullName: addr.full_name,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 ?? '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postal_code,
      country: addr.country,
      isDefault: addr.is_default,
    });
    setAddrErrors({});
    setAddrServerError(null);
    setAddressDialogOpen(true);
  };

  const handleAddressSave = async (e: FormEvent) => {
    e.preventDefault();
    setAddrServerError(null);

    const parsed = addressSchema.safeParse(addrForm);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        const key = String(i.path[0] ?? 'form');
        if (!next[key]) next[key] = i.message;
      });
      setAddrErrors(next);
      return;
    }

    setAddrErrors({});
    const payload = {
      label: parsed.data.label,
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      line1: parsed.data.line1,
      line2: parsed.data.line2 || null,
      city: parsed.data.city,
      state: parsed.data.state,
      postal_code: parsed.data.postalCode,
      country: parsed.data.country.toUpperCase(),
      is_default: parsed.data.isDefault,
    };

    try {
      if (editingAddress) {
        await updateAddressMutation.mutateAsync({ id: editingAddress.id, data: payload });
      } else {
        await createAddressMutation.mutateAsync(payload);
      }
      setAddressDialogOpen(false);
    } catch (err) {
      setAddrServerError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  };

  const handleDeleteAddress = async (addr: Address) => {
    if (!window.confirm(`Remove saved address "${addr.label}"?`)) return;
    await deleteAddressMutation.mutateAsync(addr.id);
  };

  const isSavingAddr = createAddressMutation.isPending || updateAddressMutation.isPending;

  return (
    <>
      <SEO title="Profile & Addresses" path="/profile" noIndex />
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Account
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
                {profile?.full_name || 'Your Profile'}
              </h1>
              <Badge variant={isAdmin ? 'accent' : 'secondary'}>
                <Shield className="h-3 w-3" />
                {isAdmin ? 'Admin' : 'Customer'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{user?.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Button asChild variant="outline" size="sm">
                <Link to="/admin">Open Admin</Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Profile Form Card */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
            Personal Details
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Account role is managed strictly on the server and cannot be edited here.
          </p>

          <form onSubmit={handleProfileSave} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Full name</Label>
              <Input
                id="prof-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={Boolean(profileErrors.fullName)}
              />
              {profileErrors.fullName && (
                <p className="text-xs text-danger">{profileErrors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-phone">Phone number</Label>
              <Input
                id="prof-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={Boolean(profileErrors.phone)}
              />
              {profileErrors.phone && (
                <p className="text-xs text-danger">{profileErrors.phone}</p>
              )}
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" disabled={updateProfileMutation.isPending}>
                {updateProfileMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
              {profileNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {profileNotice}
                </span>
              )}
              {profileError && <span className="text-xs text-danger">{profileError}</span>}
            </div>
          </form>
        </div>

        <Separator />

        {/* Addresses */}
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
                Saved Addresses
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose a default delivery destination for faster checkout.
              </p>
            </div>
            <Button onClick={openNewAddress} size="sm">
              <Plus className="h-4 w-4" />
              Add Address
            </Button>
          </div>

          {addressesQuery.isLoading ? (
            <div className="flex items-center justify-center rounded-2xl border border-border bg-surface p-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : addressesQuery.data && addressesQuery.data.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {addressesQuery.data.map((addr) => (
                <article
                  key={addr.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-foreground">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        {addr.label}
                      </div>
                      {addr.is_default && <Badge variant="accent">Default</Badge>}
                    </div>
                    <p className="text-sm font-medium text-foreground">{addr.full_name}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ''}
                      <br />
                      {addr.city}, {addr.state} — {addr.postal_code}
                    </p>
                    <p className="text-xs text-tertiary tabular-nums">{addr.phone}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Button variant="outline" size="sm" onClick={() => openEditAddress(addr)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {!addr.is_default && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={setDefaultMutation.isPending}
                        onClick={() => setDefaultMutation.mutate(addr.id)}
                      >
                        <Star className="h-3.5 w-3.5" />
                        Set default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-danger hover:bg-danger-subtle hover:text-danger"
                      disabled={deleteAddressMutation.isPending}
                      onClick={() => handleDeleteAddress(addr)}
                      aria-label={`Delete ${addr.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-12 text-center">
              <MapPin className="mx-auto h-7 w-7 text-tertiary" strokeWidth={1.4} />
              <p className="mt-3 text-sm font-medium text-foreground">
                No saved addresses yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your shipping address now to breeze through checkout.
              </p>
              <Button onClick={openNewAddress} size="sm" className="mt-5">
                <Plus className="h-4 w-4" />
                Add First Address
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Add / Edit Address Dialog */}
      <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAddress ? 'Edit Address' : 'Add Address'}</DialogTitle>
            <DialogDescription>
              All fields are validated before saving to your RLS-protected address book.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddressSave} className="mt-4 space-y-4" noValidate>
            {addrServerError && (
              <div
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger"
              >
                {addrServerError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="addr-label">Label</Label>
                <Input
                  id="addr-label"
                  placeholder="Home / Studio"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm((s) => ({ ...s, label: e.target.value }))}
                />
                {addrErrors.label && <p className="text-xs text-danger">{addrErrors.label}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addr-phone">Phone</Label>
                <Input
                  id="addr-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((s) => ({ ...s, phone: e.target.value }))}
                />
                {addrErrors.phone && <p className="text-xs text-danger">{addrErrors.phone}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addr-name">Recipient full name</Label>
              <Input
                id="addr-name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm((s) => ({ ...s, fullName: e.target.value }))}
              />
              {addrErrors.fullName && (
                <p className="text-xs text-danger">{addrErrors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addr-line1">Address line 1</Label>
              <Input
                id="addr-line1"
                placeholder="Apartment, street, building"
                value={addrForm.line1}
                onChange={(e) => setAddrForm((s) => ({ ...s, line1: e.target.value }))}
              />
              {addrErrors.line1 && <p className="text-xs text-danger">{addrErrors.line1}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addr-line2">Address line 2 (optional)</Label>
              <Input
                id="addr-line2"
                placeholder="Landmark, area"
                value={addrForm.line2}
                onChange={(e) => setAddrForm((s) => ({ ...s, line2: e.target.value }))}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="addr-city">City</Label>
                <Input
                  id="addr-city"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((s) => ({ ...s, city: e.target.value }))}
                />
                {addrErrors.city && <p className="text-xs text-danger">{addrErrors.city}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addr-state">State</Label>
                <Input
                  id="addr-state"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((s) => ({ ...s, state: e.target.value }))}
                />
                {addrErrors.state && <p className="text-xs text-danger">{addrErrors.state}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addr-pin">PIN code</Label>
                <Input
                  id="addr-pin"
                  inputMode="numeric"
                  placeholder="400001"
                  maxLength={6}
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm((s) => ({ ...s, postalCode: e.target.value }))}
                />
                {addrErrors.postalCode && (
                  <p className="text-xs text-danger">{addrErrors.postalCode}</p>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-1 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={addrForm.isDefault}
                onChange={(e) => setAddrForm((s) => ({ ...s, isDefault: e.target.checked }))}
                className="h-4 w-4 rounded border-border accent-[var(--accent)]"
              />
              Set as default shipping address
            </label>

            <div className="flex items-center justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddressDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingAddr}>
                {isSavingAddr && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingAddress ? 'Save Address' : 'Add Address'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
