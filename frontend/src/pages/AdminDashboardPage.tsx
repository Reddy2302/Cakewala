import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  FolderPlus,
  IndianRupee,
  MessageSquare,
  Package,
  Plus,
  Printer,
  Search,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

type AdminTab =
  | 'analytics'
  | 'orders'
  | 'products'
  | 'deliveries'
  | 'inventory'
  | 'coupons'
  | 'customers'
  | 'settings';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('analytics');

  // Queries
  const { data: analyticsData } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch<{ analytics: any }>('/admin/analytics'),
    enabled: Boolean(user && ['ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'].includes(user.role)),
  });

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const { data: ordersData } = useQuery({
    queryKey: ['admin-orders', orderSearch, orderStatusFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (orderSearch) qs.set('q', orderSearch);
      if (orderStatusFilter) qs.set('status', orderStatusFilter);
      return apiFetch<{ orders: any[] }>(`/orders?${qs.toString()}`);
    },
    enabled: tab === 'orders',
  });

  const { data: prodData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiFetch<{ products: any[] }>('/products?limit=50&available=false'),
    enabled: tab === 'products',
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<{ categories: any[] }>('/categories'),
    enabled: tab === 'products',
  });

  const { data: deliveriesData } = useQuery({
    queryKey: ['admin-deliveries'],
    queryFn: () => apiFetch<{ deliveries: any[] }>('/deliveries'),
    enabled: tab === 'deliveries',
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

  const { data: reviewsData } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => apiFetch<{ reviews: any[] }>('/reviews/admin'),
    enabled: tab === 'customers',
  });

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings: any }>('/settings/public'),
    enabled: tab === 'settings',
  });

  // Form States
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState(15);
  const [newCouponType, setNewCouponType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');

  const [cakeName, setCakeName] = useState('');
  const [cakeFlavour, setCakeFlavour] = useState('');
  const [cakePrice, setCakePrice] = useState('1299');
  const [cakeCategoryId, setCakeCategoryId] = useState('');
  const [cakeShortDesc, setCakeShortDesc] = useState('');
  const [cakeImageUrl, setCakeImageUrl] = useState('');
  const [cakeEggless, setCakeEggless] = useState(true);
  const [cakeBestSeller, setCakeBestSeller] = useState(false);
  const [cakeNewArrival, setCakeNewArrival] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [productMsg, setProductMsg] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [ingName, setIngName] = useState('');
  const [ingCat, setIngCat] = useState('Flour');
  const [ingUnit, setIngUnit] = useState('kg');
  const [ingStock, setIngStock] = useState('25');
  const [ingThreshold, setIngThreshold] = useState('5');
  const [ingSupplier, setIngSupplier] = useState('');

  const [settingsForm, setSettingsForm] = useState({
    bakeryName: 'Taste My Cake',
    supportEmail: 'cakeberry963@gmail.com',
    supportPhone: '+91 9008738206',
    address: 'G-01, Sai Avenue, Near Narsimha Swami Temple, 1st-A Cross, Green House Layout, Doddathoguru, Electronic City Phase 1, Bangalore 560100',
    baseDeliveryCharge: '99',
    freeDeliveryThreshold: '1499',
    taxPercentage: '5',
  });
  const [settingsSaved, setSettingsSaved] = useState('');

  useEffect(() => {
    if (settingsData?.settings) {
      const s = settingsData.settings;
      setSettingsForm({
        bakeryName: s.bakeryName || 'Taste My Cake',
        supportEmail: s.supportEmail || 'cakeberry963@gmail.com',
        supportPhone: s.supportPhone || '+91 9008738206',
        address: s.address || '',
        baseDeliveryCharge: String(s.baseDeliveryCharge ?? 99),
        freeDeliveryThreshold: String(s.freeDeliveryThreshold ?? 1499),
        taxPercentage: String(s.taxPercentage ?? 5),
      });
    }
  }, [settingsData?.settings]);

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

  const updateDelivery = async (id: string, payload: Record<string, string>) => {
    await apiFetch(`/deliveries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] });
  };

  const adjustIngredient = async (id: string, type: 'STOCK_IN' | 'STOCK_OUT', quantity: number) => {
    await apiFetch(`/inventory/ingredients/${id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ type, quantity, reason: 'Admin manual adjustment' }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
  };

  const createIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/inventory/ingredients', {
      method: 'POST',
      body: JSON.stringify({
        name: ingName,
        category: ingCat,
        unit: ingUnit,
        currentStock: Number(ingStock),
        lowStockThreshold: Number(ingThreshold),
        costPerUnit: 100,
        supplierName: ingSupplier || 'Local Supplier',
      }),
    });
    setIngName('');
    setIngSupplier('');
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const expiresAt = new Date(Date.now() + 90 * 86400000).toISOString();
    await apiFetch('/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: newCouponCode,
        description:
          newCouponType === 'PERCENTAGE'
            ? `${newCouponVal}% off seasonal patisserie treat`
            : `Flat ₹${newCouponVal} off your cake order`,
        discountType: newCouponType,
        discountValue: Number(newCouponVal),
        minOrderAmount: 500,
        expiresAt,
      }),
    });
    setNewCouponCode('');
    queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
  };

  const handleCakeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setProductMsg('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiFetch<{ url: string }>('/uploads/image', {
        method: 'POST',
        body: fd,
      });
      setCakeImageUrl(res.url);
      setProductMsg('Cake picture uploaded successfully!');
    } catch (err: any) {
      setProductMsg(err.message || 'Image upload failed');
    } finally {
      setUploadingImg(false);
    }
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const slug = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await apiFetch('/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName.trim(), slug }),
    });
    setNewCatName('');
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductMsg('');
    const categoryId = cakeCategoryId || catData?.categories?.[0]?.id;
    if (!categoryId) return;
    const slug = `${cakeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    try {
      await apiFetch('/products', {
        method: 'POST',
        body: JSON.stringify({
          name: cakeName,
          slug,
          shortDescription: cakeShortDesc || `Freshly baked homemade ${cakeName}`,
          description: cakeShortDesc || `Freshly baked homemade ${cakeName} crafted with love by Chef Vibha.`,
          categoryId,
          basePrice: Number(cakePrice),
          flavour: cakeFlavour || 'Signature',
          isEggless: cakeEggless,
          isBestSeller: cakeBestSeller,
          isNewArrival: cakeNewArrival,
          imageUrls: cakeImageUrl ? [cakeImageUrl] : undefined,
        }),
      });
      setCakeName('');
      setCakeFlavour('');
      setCakeShortDesc('');
      setCakeImageUrl('');
      setProductMsg('Cake added to catalog!');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err: any) {
      setProductMsg(err.message || 'Could not add cake');
    }
  };

  const toggleProductAvailability = async (p: any) => {
    await apiFetch(`/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable: !p.isAvailable }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
  };

  const deleteProduct = async (id: string) => {
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
  };

  const moderateReview = async (id: string, isApproved: boolean) => {
    await apiFetch(`/reviews/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const deleteReview = async (id: string) => {
    await apiFetch(`/reviews/${id}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaved('');
    await apiFetch('/settings', {
      method: 'PUT',
      body: JSON.stringify({
        bakeryName: settingsForm.bakeryName,
        supportEmail: settingsForm.supportEmail,
        supportPhone: settingsForm.supportPhone,
        address: settingsForm.address,
        baseDeliveryCharge: Number(settingsForm.baseDeliveryCharge),
        freeDeliveryThreshold: Number(settingsForm.freeDeliveryThreshold),
        taxPercentage: Number(settingsForm.taxPercentage),
      }),
    });
    setSettingsSaved('Settings saved successfully!');
    queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
  };

  const a = analyticsData?.analytics;
  const kpiCards = a
    ? [
        { label: 'Total Revenue', val: `₹${a.totalRevenue.toLocaleString()}`, icon: IndianRupee, cardBg: 'from-[#FFF0F4] to-[#FFE1E8]', iconBg: 'from-rose-500 to-pink-600' },
        { label: "Today's Sales", val: `₹${a.todaySales.toLocaleString()}`, icon: Sparkles, cardBg: 'from-[#FFF7E6] to-[#FFEBCC]', iconBg: 'from-amber-500 to-orange-500' },
        { label: 'Monthly Sales', val: `₹${a.monthlySales.toLocaleString()}`, icon: BarChart3, cardBg: 'from-[#F2F0FF] to-[#E6E0FF]', iconBg: 'from-violet-500 to-purple-600' },
        { label: 'Total Orders', val: a.totalOrders, icon: Package, cardBg: 'from-[#EBF8FF] to-[#D6F0FF]', iconBg: 'from-sky-500 to-blue-600' },
        { label: 'Pending Orders', val: a.pendingOrders, icon: AlertTriangle, cardBg: 'from-[#FFF5EB] to-[#FFE4CC]', iconBg: 'from-orange-500 to-amber-600' },
        { label: 'Completed Orders', val: a.completedOrders, icon: CheckCircle2, cardBg: 'from-[#ECFDF5] to-[#D1FAE5]', iconBg: 'from-emerald-500 to-teal-600' },
        { label: 'Total Customers', val: a.totalCustomers, icon: Users, cardBg: 'from-[#FDF2F8] to-[#FCE7F3]', iconBg: 'from-pink-500 to-rose-600' },
        { label: 'Low-Stock Alerts', val: a.lowStockIngredients.length, icon: Boxes, cardBg: 'from-[#FEF2F2] to-[#FEE2E2]', iconBg: 'from-red-500 to-rose-600' },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Multi-Gradient Control Center Header */}
      <div className="rounded-[2rem] bg-gradient-to-r from-[#4A2C2A] via-[#7B334E] to-[#C88A7B] text-cream p-7 sm:p-9 shadow-xl flex flex-wrap items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-200 text-[11px] font-semibold uppercase tracking-widest">
            <Sparkles size={12} /> Single-Bakery Control Center
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-2">Taste My Cake Admin Console</h1>
          <p className="text-xs sm:text-sm text-cream/85 mt-1">
            Signed in as <strong>{user.name}</strong> • Head Chef: <strong>Chef Vibha</strong>
          </p>
        </div>
        {a && (
          <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl px-6 py-4 text-right">
            <p className="text-xs text-amber-200 uppercase tracking-wider">Store Revenue</p>
            <p className="font-serif text-3xl font-bold text-white">₹{a.totalRevenue.toLocaleString()}</p>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          { id: 'orders', label: 'Orders & Invoices', icon: Package },
          { id: 'products', label: 'Cakes & Catalog', icon: Plus },
          { id: 'deliveries', label: 'Deliveries', icon: Truck },
          { id: 'inventory', label: 'Ingredient Inventory', icon: Boxes },
          { id: 'coupons', label: 'Coupons & Marketing', icon: Tag },
          { id: 'customers', label: 'Customers & Reviews', icon: Users },
          { id: 'settings', label: 'Bakery Settings', icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AdminTab)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition shadow-sm ${
              tab === t.id
                ? 'bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream border-transparent shadow-md'
                : 'bg-cream text-chocolate border-pastelPink hover:bg-blush/40'
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* ANALYTICS TAB */}
      {tab === 'analytics' && a && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((k) => (
              <div
                key={k.label}
                className={`bg-gradient-to-br ${k.cardBg} rounded-3xl p-5 border border-white shadow-sm hover:shadow-md transition flex items-center justify-between`}
              >
                <div>
                  <p className="text-xs font-medium text-cocoa/75">{k.label}</p>
                  <p className="font-serif text-3xl font-bold text-chocolate mt-1">{k.val}</p>
                </div>
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${k.iconBg} text-white flex items-center justify-center shadow-md`}>
                  <k.icon size={20} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Best Sellers with Gradient Bars */}
            <div className="bg-gradient-to-b from-white to-[#FFF4F6] rounded-3xl p-6 border border-pastelPink/60 shadow-sm">
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-4">Best-Selling Cakes</h2>
              <div className="space-y-4">
                {a.bestSellers.map((p: any) => {
                  const pct = Math.min(100, Math.round((p.salesCount / 250) * 100));
                  return (
                    <div key={p.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-chocolate">{p.name}</span>
                        <span className="text-roseGold font-bold">{p.salesCount} sold</span>
                      </div>
                      <div className="h-2 rounded-full bg-blush/50 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-rose-400 via-[#8C3B55] to-chocolate" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-gradient-to-b from-white to-[#FFF9F0] rounded-3xl p-6 border border-pastelPink/60 shadow-sm">
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-4">Recent Orders</h2>
              <div className="space-y-3">
                {a.recentOrders.map((o: any) => (
                  <div key={o.id} className="flex items-center justify-between text-sm bg-cream/90 px-4 py-2.5 rounded-2xl border border-pastelPink/40">
                    <div>
                      <span className="font-semibold text-chocolate">{o.orderNumber}</span>
                      <span className="block text-[11px] text-cocoa/60">{o.user?.name || o.guestName || 'Guest'}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-chocolate block">₹{o.totalAmount}</span>
                      <span className="inline-block px-2 py-0.5 rounded-full bg-blush/70 text-[10px] font-semibold text-chocolate">
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS & INVOICES TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 bg-cream p-4 rounded-2xl border border-pastelPink/50">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3.5 top-3 text-roseGold" />
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by Order Number (MC-...)"
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs"
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs font-semibold"
            >
              <option value="">All Statuses</option>
              {[
                'PENDING', 'CONFIRMED', 'PAYMENT_COMPLETED', 'PREPARING', 'BAKING',
                'DECORATION', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUND_INITIATED', 'REFUNDED',
              ].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {(ordersData?.orders || []).map((o) => (
            <div key={o.id} className="bg-gradient-to-r from-white to-[#FFF4F6] rounded-2xl p-5 border border-pastelPink/60 flex flex-wrap items-center justify-between gap-4 shadow-sm">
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
                  className="p-2.5 rounded-xl bg-blush/70 text-chocolate hover:bg-pastelPink transition"
                  title="Print Invoice"
                >
                  <Printer size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CAKES & CATALOG TAB */}
      {tab === 'products' && (
        <div className="space-y-8">
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={createProduct} className="lg:col-span-2 bg-gradient-to-br from-white to-[#FFF3F6] rounded-3xl p-6 border border-pastelPink/60 space-y-4 shadow-sm">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">Add New Cake &amp; Upload Picture</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input required value={cakeName} onChange={(e) => setCakeName(e.target.value)} placeholder="Cake Name (e.g. Berry Bliss)" className="px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs" />
                <select value={cakeCategoryId || catData?.categories?.[0]?.id || ''} onChange={(e) => setCakeCategoryId(e.target.value)} className="px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs">
                  {(catData?.categories || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input required value={cakeFlavour} onChange={(e) => setCakeFlavour(e.target.value)} placeholder="Flavour (e.g. Strawberry)" className="px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs" />
                <input required type="number" min={100} value={cakePrice} onChange={(e) => setCakePrice(e.target.value)} placeholder="Base Price (₹)" className="px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs" />
              </div>

              <input value={cakeShortDesc} onChange={(e) => setCakeShortDesc(e.target.value)} placeholder="Short description (e.g. Homemade sponge with fresh cream & berries)" className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs" />

              <div className="grid sm:grid-cols-2 gap-3 items-center">
                <label className="flex items-center justify-center gap-2 border-2 border-dashed border-roseGold/50 rounded-2xl p-3 cursor-pointer hover:bg-blush/30 text-xs text-chocolate font-semibold">
                  <Upload size={15} className="text-roseGold" />
                  <span>{uploadingImg ? 'Uploading photo...' : 'Upload Cake Picture (JPG/PNG/WEBP)'}</span>
                  <input type="file" accept="image/*" onChange={handleCakeImageUpload} className="hidden" />
                </label>
                <input value={cakeImageUrl} onChange={(e) => setCakeImageUrl(e.target.value)} placeholder="Or paste Cake Image URL (https://...)" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-xs" />
              </div>

              {cakeImageUrl && (
                <div className="flex items-center gap-3">
                  <img src={cakeImageUrl} alt="Cake preview" className="w-16 h-16 rounded-xl object-cover border border-pastelPink" />
                  <span className="text-xs text-emerald-700 font-medium">Picture ready ✓</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap gap-4 text-xs text-chocolate">
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={cakeEggless} onChange={(e) => setCakeEggless(e.target.checked)} className="accent-chocolate" /> 100% Eggless</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={cakeBestSeller} onChange={(e) => setCakeBestSeller(e.target.checked)} className="accent-chocolate" /> Best Seller</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={cakeNewArrival} onChange={(e) => setCakeNewArrival(e.target.checked)} className="accent-chocolate" /> New Arrival</label>
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-full bg-gradient-to-r from-chocolate via-[#7A3E48] to-roseGold text-cream text-xs font-semibold hover:opacity-95 transition shadow-md">
                  + Add Cake to Catalog
                </button>
              </div>
              {productMsg && <p className="text-xs text-roseGold font-medium">{productMsg}</p>}
            </form>

            {/* Dynamic Category Creator */}
            <form onSubmit={createCategory} className="bg-gradient-to-br from-white to-[#FFF7EC] rounded-3xl p-6 border border-pastelPink/60 space-y-4 h-fit shadow-sm">
              <h2 className="font-serif text-2xl font-semibold text-chocolate flex items-center gap-2">
                <FolderPlus size={20} className="text-roseGold" /> Add Category
              </h2>
              <input
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category Name (e.g. Jar Cakes)"
                className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs"
              />
              <button type="submit" className="w-full py-2.5 rounded-full bg-chocolate text-cream text-xs font-semibold hover:bg-roseGold transition">
                Create Category
              </button>
              <p className="text-[11px] text-cocoa/60">Active Categories: {catData?.categories?.length ?? 18}</p>
            </form>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(prodData?.products || []).map((p) => (
              <div key={p.id} className="bg-cream rounded-2xl p-4 border border-pastelPink/60 flex gap-3 items-center shadow-sm">
                <img src={p.images?.[0]?.url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80'} alt={p.name} className="w-16 h-16 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-lg font-semibold text-chocolate truncate">{p.name}</p>
                  <p className="text-xs text-roseGold">₹{p.basePrice} • {p.flavour}</p>
                  <button
                    type="button"
                    onClick={() => toggleProductAvailability(p)}
                    className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      p.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {p.isAvailable ? 'In Stock' : 'Hidden'}
                  </button>
                </div>
                <button type="button" onClick={() => deleteProduct(p.id)} className="p-2 text-roseGold hover:text-red-600" title="Delete Cake">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DELIVERIES TAB */}
      {tab === 'deliveries' && (
        <div className="space-y-4">
          {(deliveriesData?.deliveries || []).map((d) => (
            <div key={d.id} className="bg-gradient-to-r from-white to-[#F3F8FF] rounded-2xl p-5 border border-pastelPink/60 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div>
                <p className="font-serif text-xl font-semibold text-chocolate">{d.order?.orderNumber}</p>
                <p className="text-xs text-cocoa/75">
                  Pincode: <strong>{d.pincode}</strong> • Date: {new Date(d.scheduledDate).toLocaleDateString()} • {d.slot?.label}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  defaultValue={d.partnerName || ''}
                  placeholder="Partner Name"
                  onBlur={(e) => e.target.value && updateDelivery(d.id, { partnerName: e.target.value })}
                  className="px-3 py-1.5 rounded-xl bg-ivory border border-pastelPink text-xs w-36"
                />
                <select
                  value={d.status}
                  onChange={(e) => updateDelivery(d.id, { status: e.target.value })}
                  className="px-3 py-1.5 rounded-xl bg-ivory border border-pastelPink text-xs font-semibold"
                >
                  {['SCHEDULED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
          {deliveriesData?.deliveries?.length === 0 && (
            <p className="text-sm text-cocoa/60">No scheduled deliveries yet.</p>
          )}
        </div>
      )}

      {/* INGREDIENT INVENTORY TAB */}
      {tab === 'inventory' && (
        <div className="space-y-6">
          <form onSubmit={createIngredient} className="bg-cream rounded-2xl p-5 border border-pastelPink/60 flex flex-wrap gap-3 items-center">
            <input required value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder="New Ingredient Name" className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs" />
            <select value={ingCat} onChange={(e) => setIngCat(e.target.value)} className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs">
              {['Flour', 'Sugar', 'Butter', 'Chocolate', 'Cream', 'Eggs', 'Fruits', 'Decorative', 'Packaging'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input value={ingStock} onChange={(e) => setIngStock(e.target.value)} type="number" placeholder="Stock" className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs w-24" />
            <input value={ingUnit} onChange={(e) => setIngUnit(e.target.value)} placeholder="Unit (kg/l/pcs)" className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs w-24" />
            <input value={ingThreshold} onChange={(e) => setIngThreshold(e.target.value)} type="number" placeholder="Low Alert" className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs w-24" />
            <input value={ingSupplier} onChange={(e) => setIngSupplier(e.target.value)} placeholder="Supplier Name" className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs" />
            <button type="submit" className="px-5 py-2 rounded-full bg-chocolate text-cream text-xs font-semibold">+ Add Ingredient</button>
          </form>

          <div className="space-y-3">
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
        </div>
      )}

      {/* COUPONS & MARKETING TAB */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form onSubmit={createCoupon} className="bg-cream rounded-2xl p-5 border border-pastelPink/50 flex flex-wrap gap-3 items-center">
            <input required value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} placeholder="COUPON CODE" className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs uppercase" />
            <select value={newCouponType} onChange={(e) => setNewCouponType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-ivory border border-pastelPink text-xs">
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed (₹)</option>
            </select>
            <input type="number" value={newCouponVal} onChange={(e) => setNewCouponVal(Number(e.target.value))} placeholder="Value" className="px-4 py-2 rounded-xl bg-ivory border border-pastelPink text-xs w-28" />
            <button type="submit" className="px-5 py-2 rounded-full bg-gradient-to-r from-chocolate to-roseGold text-cream text-xs font-semibold">Create Coupon</button>
          </form>
          <div className="grid sm:grid-cols-3 gap-4">
            {(couponsData?.coupons || []).map((c) => (
              <div key={c.id} className="bg-gradient-to-br from-white to-[#FFF2F5] rounded-2xl p-5 border border-pastelPink/60 shadow-sm">
                <p className="font-bold text-chocolate">{c.code}</p>
                <p className="text-xs text-cocoa/75 mt-1">{c.description}</p>
                <p className="text-[11px] text-roseGold mt-2">Used: {c.usedCount} times</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMERS & REVIEWS TAB */}
      {tab === 'customers' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-cream rounded-3xl p-6 border border-pastelPink/60 space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-chocolate">Registered Customers</h2>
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

          <div className="bg-cream rounded-3xl p-6 border border-pastelPink/60 space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-chocolate flex items-center gap-2">
              <MessageSquare size={18} className="text-roseGold" /> Customer Reviews (Admin Only)
            </h2>
            {(reviewsData?.reviews || []).map((r) => (
              <div key={r.id} className="p-3.5 rounded-2xl bg-ivory border border-pastelPink/40 text-xs space-y-2">
                <div className="flex justify-between font-semibold text-chocolate">
                  <span>{r.user?.name} — {r.product?.name}</span>
                  <span>{r.rating} ★</span>
                </div>
                <p className="text-cocoa/80">{r.comment}</p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => moderateReview(r.id, !r.isApproved)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                      r.isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.isApproved ? 'Approved' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReview(r.id)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold hover:bg-red-200 transition"
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                </div>
              </div>
            ))}
            {reviewsData?.reviews?.length === 0 && <p className="text-xs text-cocoa/60">No customer reviews yet.</p>}
          </div>
        </div>
      )}

      {/* BAKERY SETTINGS TAB */}
      {tab === 'settings' && (
        <form onSubmit={saveSettings} className="bg-gradient-to-br from-white to-[#FFF4F6] rounded-3xl p-7 border border-pastelPink/60 max-w-2xl space-y-4 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-chocolate">Bakery Business Settings</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">Bakery Name</label>
              <input value={settingsForm.bakeryName} onChange={(e) => setSettingsForm({ ...settingsForm, bakeryName: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">Support Email</label>
              <input value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">Support Phone</label>
              <input value={settingsForm.supportPhone} onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">GST Rate (%)</label>
              <input type="number" value={settingsForm.taxPercentage} onChange={(e) => setSettingsForm({ ...settingsForm, taxPercentage: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">Base Delivery Charge (₹)</label>
              <input type="number" value={settingsForm.baseDeliveryCharge} onChange={(e) => setSettingsForm({ ...settingsForm, baseDeliveryCharge: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-cocoa/70 block mb-1">Free Delivery Threshold (₹)</label>
              <input type="number" value={settingsForm.freeDeliveryThreshold} onChange={(e) => setSettingsForm({ ...settingsForm, freeDeliveryThreshold: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-cocoa/70 block mb-1">Bakery Address</label>
            <input value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-pastelPink text-sm" />
          </div>
          <button type="submit" className="px-7 py-3 rounded-full bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream text-xs font-semibold hover:opacity-95 transition">
            Save Business Settings
          </button>
          {settingsSaved && <p className="text-xs text-emerald-700 font-semibold">{settingsSaved}</p>}
        </form>
      )}
    </div>
  );
}
