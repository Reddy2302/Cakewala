import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Heart, MapPin, Package, User as UserIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

export function CustomerDashboardPage() {
  const { user, refreshUser } = useAuth();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(params.get('tab') || 'orders');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');

  const { data: ordersData } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => apiFetch<{ orders: any[] }>('/orders/my'),
    enabled: Boolean(user),
  });

  const { data: addrData } = useQuery({
    queryKey: ['my-addresses'],
    queryFn: () => apiFetch<{ addresses: any[] }>('/users/addresses'),
    enabled: Boolean(user),
  });

  const { data: loyaltyData } = useQuery({
    queryKey: ['my-loyalty'],
    queryFn: () => apiFetch<{ loyaltyPoints: number; referralCode: string; transactions: any[] }>('/users/loyalty'),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto p-16 text-center space-y-4">
        <h1 className="font-serif text-3xl text-chocolate">Sign In Required</h1>
        <Link to="/login" className="inline-block px-7 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
          Go to Login
        </Link>
      </div>
    );
  }

  const cancelOrder = async (orderId: string) => {
    try {
      await apiFetch(`/orders/${orderId}/cancel`, { method: 'POST' });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/users/profile', { method: 'PUT', body: JSON.stringify({ name, phone }) });
    await refreshUser();
    setProfileMsg('Profile updated!');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-chocolate text-cream rounded-3xl p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-pastelPink uppercase tracking-wider">Patisserie Member</p>
          <h1 className="font-serif text-3xl font-semibold mt-1">Welcome, {user.name}</h1>
          <p className="text-xs text-cream/75 mt-1">Referral Code: <strong className="text-pastelPink">{user.referralCode}</strong></p>
        </div>
        <div className="bg-white/10 rounded-2xl px-5 py-3 text-center">
          <p className="text-xs text-pastelPink">Loyalty Balance</p>
          <p className="text-2xl font-bold">{loyaltyData?.loyaltyPoints ?? user.loyaltyPoints} pts</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'orders', label: 'My Orders', icon: Package },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'loyalty', label: 'Loyalty & Referrals', icon: Award },
          { id: 'profile', label: 'Profile & Settings', icon: UserIcon },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border transition ${
              tab === t.id ? 'bg-chocolate text-cream border-chocolate' : 'bg-cream text-chocolate border-pastelPink'
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {(ordersData?.orders || []).map((o) => (
            <div key={o.id} className="bg-cream rounded-3xl p-6 border border-pastelPink/50 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif text-xl font-semibold text-chocolate">{o.orderNumber}</p>
                <p className="text-xs text-cocoa/70">
                  {new Date(o.createdAt).toLocaleDateString()} • {o.items.length} item(s) • ₹{o.totalAmount}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-blush text-chocolate text-xs font-semibold">
                  {o.status.replace(/_/g, ' ')}
                </span>
                <Link to={`/track-order?order=${o.orderNumber}`} className="text-xs text-roseGold font-semibold underline">
                  Track
                </Link>
                {['PENDING', 'CONFIRMED', 'PAYMENT_COMPLETED'].includes(o.status) && (
                  <button type="button" onClick={() => cancelOrder(o.id)} className="text-xs text-red-600 underline">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
          {ordersData?.orders?.length === 0 && <p className="text-sm text-cocoa/60">No orders placed yet.</p>}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid sm:grid-cols-2 gap-4">
          {(addrData?.addresses || []).map((a) => (
            <div key={a.id} className="bg-cream rounded-2xl p-5 border border-pastelPink/50 text-sm">
              <p className="font-semibold text-chocolate">{a.label} — {a.recipientName}</p>
              <p className="text-xs text-cocoa/75 mt-1">{a.line1}, {a.city}, {a.state} - {a.pincode}</p>
              <p className="text-xs text-roseGold mt-1">{a.phone}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'loyalty' && (
        <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50 space-y-3">
          <h2 className="font-serif text-2xl font-semibold text-chocolate">Loyalty Transactions</h2>
          {(loyaltyData?.transactions || []).map((tx) => (
            <div key={tx.id} className="flex justify-between text-sm border-b border-pastelPink/30 pb-2">
              <span>{tx.description}</span>
              <strong className={tx.points > 0 ? 'text-emerald-700' : 'text-roseGold'}>
                {tx.points > 0 ? `+${tx.points}` : tx.points} pts
              </strong>
            </div>
          ))}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="bg-cream rounded-3xl p-7 border border-pastelPink/50 max-w-lg space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-chocolate">Edit Profile</h2>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <button type="submit" className="px-7 py-3 rounded-full bg-chocolate text-cream text-xs font-semibold">
            Save Changes
          </button>
          {profileMsg && <p className="text-xs text-emerald-700">{profileMsg}</p>}
        </form>
      )}
    </div>
  );
}
