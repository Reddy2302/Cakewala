import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Boxes, Package, Plus, Printer, Settings, Tag, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'analytics' | 'orders' | 'products' | 'inventory' | 'coupons' | 'customers' | 'settings'>('analytics');

  const { data: analyticsData } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch<{ analytics: any }>('/admin/analytics'),
    enabled: Boolean(user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role)),
  });

  const { data: ordersData } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => apiFetch<{ orders: any[] }>('/orders'),
    enabled: tab === 'orders',
  });

  const { data: invData } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: () => apiFetch<{ ingredients: any[]; lowStockCount: number }>('/inventory/ingredients'),
    enabled: tab === 'inventory',
  });

  const { data: couponsData } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => apiFetch<{ coupons: any[] }>('/coupons'),
    enabled: tab === 'coupons',
  });

  const { data: customersData } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => apiFetch<{ customers: any[] }>('/admin/customers'),
    enabled: tab === 'customers',
  });

  const { data: prodData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiFetch<{ products: any[] }>('/products?limit=50&available=false'),
    enabled: tab === 'products',
  });

  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState(15);

  if (!user || !['ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'].includes(user.role)) {
    return <div className="p-16 text-center font-serif text-2xl text-chocolate">Admin Authorization Required</div>;
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    await apiFetch(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
  };

  const adjustIngredient = async (id: string, type: 'STOCK_IN' | 'STOCK_OUT', quantity: number) => {
    await apiFetch(`/inventory/ingredients/${id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ type, quantity, reason: 'Admin manual adjustment' }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const expiresAt = new Date(Date.now() + 90 * 86400000).toISOString();
    await apiFetch('/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: newCouponCode,
        description: `${newCouponVal}% off seasonal patisserie treat`,
        discountType: 'PERCENTAGE',
        discountValue: Number(newCouponVal),
        minOrderAmount: 500,
        expiresAt,
      }),
    });
    setNewCouponCode('');
    queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
  };

  const a = analyticsData?.analytics;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Single-Bakery Control Center</p>
          <h1 className="font-serif text-4xl font-semibold text-chocolate">Taste My Cake Admin Console</h1>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          { id: 'orders', label: 'Orders & Invoices', icon: Package },
          { id: 'products', label: 'Cakes & Catalog', icon: Plus },
          { id: 'inventory', label: 'Ingredient Inventory', icon: Boxes },
          { id: 'coupons', label: 'Coupons & Marketing', icon: Tag },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'settings', label: 'Bakery Settings', icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition ${
              tab === t.id ? 'bg-chocolate text-cream border-chocolate' : 'bg-cream text-chocolate border-pastelPink'
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && a && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', val: `₹${a.totalRevenue.toLocaleString()}` },
              { label: "Today's Sales", val: `₹${a.todaySales.toLocaleString()}` },
              { label: 'Monthly Sales', val: `₹${a.monthlySales.toLocaleString()}` },
              { label: 'Total Orders', val: a.totalOrders },
              { label: 'Pending Orders', val: a.pendingOrders },
              { label: 'Completed Orders', val: a.completedOrders },
              { label: 'Total Customers', val: a.totalCustomers },
              { label: 'Low-Stock Ingredients', val: a.lowStockIngredients.length },
            ].map((k) => (
              <div key={k.label} className="bg-cream rounded-2xl p-5 border border-pastelPink/50">
                <p className="text-xs text-cocoa/65">{k.label}</p>
                <p className="font-serif text-3xl font-bold text-chocolate mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50">
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-4">Best-Selling Cakes</h2>
              <div className="space-y-3">
                {a.bestSellers.map((p: any) => (
                  <div key={p.id} className="flex justify-between text-sm border-b border-pastelPink/30 pb-2">
                    <span className="font-medium text-chocolate">{p.name}</span>
                    <span className="text-roseGold font-semibold">{p.salesCount} sold</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50">
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-4">Recent Orders</h2>
              <div className="space-y-3">
                {a.recentOrders.map((o: any) => (
                  <div key={o.id} className="flex justify-between text-sm border-b border-pastelPink/30 pb-2">
                    <span>{o.orderNumber}</span>
                    <span className="font-semibold text-chocolate">₹{o.totalAmount} • {o.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {(ordersData?.orders || []).map((o) => (
            <div key={o.id} className="bg-cream rounded-2xl p-5 border border-pastelPink/50 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif text-xl font-semibold text-chocolate">{o.orderNumber}</p>
                <p className="text-xs text-cocoa/70">
                  {o.user?.name || o.guestName} • ₹{o.totalAmount} • {o.items.length} item(s)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={o.status}
                  onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                  className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs font-semibold"
                >
                  {[
                    'PENDING', 'CONFIRMED', 'PAYMENT_COMPLETED', 'PREPARING', 'BAKING',
                    'DECORATION', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUNDED',
                  ].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-xl bg-blush/60 text-chocolate hover:bg-pastelPink"
                  title="Print Invoice"
                >
                  <Printer size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'products' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(prodData?.products || []).map((p) => (
            <div key={p.id} className="bg-cream rounded-2xl p-4 border border-pastelPink/50 flex gap-3 items-center">
              <img src={p.images?.[0]?.url} alt={p.name} className="w-16 h-16 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-serif text-lg font-semibold text-chocolate truncate">{p.name}</p>
                <p className="text-xs text-roseGold">₹{p.basePrice} • {p.flavour}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-4">
          {(invData?.ingredients || []).map((ing) => {
            const low = Number(ing.currentStock) <= Number(ing.lowStockThreshold);
            return (
              <div key={ing.id} className="bg-cream rounded-2xl p-5 border border-pastelPink/50 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-chocolate">
                    {ing.name} {low && <span className="ml-2 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px]">LOW STOCK</span>}
                  </p>
                  <p className="text-xs text-cocoa/70">
                    Current: <strong>{ing.currentStock} {ing.unit}</strong> • Threshold: {ing.lowStockThreshold} {ing.unit} • Supplier: {ing.supplierName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => adjustIngredient(ing.id, 'STOCK_IN', 5)} className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                    +5 {ing.unit}
                  </button>
                  <button type="button" onClick={() => adjustIngredient(ing.id, 'STOCK_OUT', 2)} className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                    -2 {ing.unit}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'coupons' && (
        <div className="space-y-6">
          <form onSubmit={createCoupon} className="bg-cream rounded-2xl p-5 border border-pastelPink/50 flex flex-wrap gap-3 items-center">
            <input required value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} placeholder="COUPON CODE" className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs uppercase" />
            <input type="number" value={newCouponVal} onChange={(e) => setNewCouponVal(Number(e.target.value))} placeholder="% Discount" className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs w-28" />
            <button type="submit" className="px-5 py-2 rounded-full bg-chocolate text-cream text-xs font-semibold">Create Coupon</button>
          </form>
          <div className="grid sm:grid-cols-3 gap-4">
            {(couponsData?.coupons || []).map((c) => (
              <div key={c.id} className="bg-cream rounded-2xl p-5 border border-pastelPink/50">
                <p className="font-bold text-chocolate">{c.code}</p>
                <p className="text-xs text-cocoa/75 mt-1">{c.description}</p>
                <p className="text-[11px] text-roseGold mt-2">Used: {c.usedCount} times</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50 space-y-3">
          {(customersData?.customers || []).map((c) => (
            <div key={c.id} className="flex justify-between text-sm border-b border-pastelPink/30 pb-2">
              <div>
                <p className="font-semibold text-chocolate">{c.name}</p>
                <p className="text-xs text-cocoa/65">{c.email}</p>
              </div>
              <div className="text-right text-xs">
                <p>{c._count.orders} orders</p>
                <p className="text-roseGold">{c.loyaltyPoints} pts</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && (
        <div className="bg-cream rounded-3xl p-7 border border-pastelPink/50 space-y-3 text-sm">
          <h2 className="font-serif text-2xl font-semibold text-chocolate">Bakery Business Settings</h2>
          <p>Bakery Name: <strong>Taste My Cake</strong></p>
          <p>Base Delivery Charge: <strong>₹99</strong> (Free above ₹1,499)</p>
          <p>GST Rate: <strong>5%</strong></p>
          <p>Email: <strong>cakeberry963@gmail.com</strong></p>
          <p>Phone: <strong>+91 9008738206</strong></p>
          <p>Location: <strong>G-01, Sai Avenue, Near Narsimha Swami Temple, 1st-A Cross, Green House Layout, Doddathoguru, Electronic City Phase 1, Bangalore 560100</strong></p>
          <p>Serviceable Bangalore Pincodes (Doddathoguru 560100 &amp; nearby areas) configured in database.</p>
        </div>
      )}
    </div>
  );
}
