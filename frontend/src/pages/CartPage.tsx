import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { apiFetch } from '../services/api';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const deliveryFee = subtotal >= 1499 || subtotal === 0 ? 0 : 99;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * 0.05);
  const total = taxable + tax + deliveryFee;

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMsg(null);
    try {
      const res = await apiFetch<{ coupon: { code: string; discount: number; description: string } }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, subtotal }),
      });
      setDiscount(res.coupon.discount);
      setCouponMsg(`Applied ${res.coupon.code}: -₹${res.coupon.discount}`);
    } catch (err: any) {
      setDiscount(0);
      setCouponMsg(err.message);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <ShoppingBag size={48} className="mx-auto text-roseGold" />
        <h1 className="font-serif text-4xl font-semibold text-chocolate">Your Patisserie Box is Empty</h1>
        <p className="text-sm text-cocoa/70">Explore our handcrafted Belgian chocolate, red velvet, and bespoke celebration cakes.</p>
        <Link
          to="/shop"
          className="inline-block px-8 py-3.5 rounded-full bg-chocolate text-cream text-sm font-semibold hover:bg-roseGold transition"
        >
          Browse Cakes
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-4xl font-semibold text-chocolate mb-8">Shopping Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-cream rounded-3xl p-5 border border-pastelPink/50 flex flex-col sm:flex-row items-center gap-5"
            >
              <img
                src={item.imageUrl || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80'}
                alt={item.productName}
                className="w-24 h-24 rounded-2xl object-cover"
              />
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-serif text-xl font-semibold text-chocolate">{item.productName}</h3>
                <p className="text-xs text-roseGold font-medium">{item.variantLabel}</p>
                {item.customCake && (
                  <p className="text-[11px] text-cocoa/70 mt-1">
                    {item.customCake.designStyle} • {item.customCake.colourPalette}
                    {item.customCake.cakeMessage ? ` • "${item.customCake.cakeMessage}"` : ''}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 bg-ivory px-3 py-1.5 rounded-full border border-pastelPink">
                <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label="Decrease">
                  <Minus size={14} />
                </button>
                <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label="Increase">
                  <Plus size={14} />
                </button>
              </div>

              <div className="text-right min-w-[80px]">
                <p className="font-bold text-chocolate">₹{item.unitPrice * item.quantity}</p>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="text-xs text-roseGold hover:underline inline-flex items-center gap-1 mt-1"
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-cream rounded-3xl p-7 border border-pastelPink/60 h-fit space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-chocolate">Order Summary</h2>

          <form onSubmit={applyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag size={14} className="absolute left-3 top-3.5 text-roseGold" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code (e.g. WELCOME15)"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-ivory border border-pastelPink text-xs uppercase"
              />
            </div>
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-chocolate text-cream text-xs font-semibold">
              Apply
            </button>
          </form>
          {couponMsg && <p className="text-xs text-roseGold font-medium">{couponMsg}</p>}

          <div className="space-y-2.5 text-sm border-y border-pastelPink/40 py-4">
            <div className="flex justify-between">
              <span className="text-cocoa/75">Subtotal</span>
              <span className="font-semibold">₹{subtotal}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span>-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-cocoa/75">GST (5%)</span>
              <span>₹{tax}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cocoa/75">Delivery</span>
              <span>{deliveryFee === 0 ? <span className="text-emerald-700 font-semibold">FREE</span> : `₹${deliveryFee}`}</span>
            </div>
          </div>

          <div className="flex justify-between items-baseline">
            <span className="font-semibold text-chocolate">Total Payable</span>
            <span className="text-2xl font-bold text-chocolate">₹{total}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout', { state: { couponCode: discount > 0 ? couponCode : '' } })}
            className="w-full py-4 rounded-full bg-chocolate text-cream font-semibold text-sm hover:bg-roseGold transition flex items-center justify-center gap-2"
          >
            Proceed to Checkout <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
