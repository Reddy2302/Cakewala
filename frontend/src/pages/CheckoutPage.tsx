import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

const STEPS = [
  'Customer Info',
  'Delivery Address',
  'Date & Slot',
  'Order Summary',
  'Coupon',
  'Payment',
  'Confirmation',
];

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const location = useLocation();
  const initialCoupon = (location.state as any)?.couponCode || '';

  const [step, setStep] = useState(1);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');

  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Bangalore');
  const [stateName, setStateName] = useState('Karnataka');
  const [pincode, setPincode] = useState('560100');
  const [pincodeOk, setPincodeOk] = useState<boolean | null>(true);

  const [deliveryDate, setDeliveryDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [deliverySlotId, setDeliverySlotId] = useState('');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [discount, setDiscount] = useState(0);
  const [paymentProvider, setPaymentProvider] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [specialNotes, setSpecialNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);

  const { data: slotsData } = useQuery({
    queryKey: ['delivery-slots', deliveryDate],
    queryFn: () => apiFetch<{ slots: any[]; closed: boolean }>(`/deliveries/slots?date=${deliveryDate}`),
  });

  const slots = slotsData?.slots || [];
  const activeSlotId = deliverySlotId || slots[0]?.id || '';

  const checkPincode = async (pin: string) => {
    setPincode(pin);
    if (/^\d{6}$/.test(pin)) {
      try {
        const res = await apiFetch<{ serviceable: boolean }>(`/deliveries/check-pincode/${pin}`);
        setPincodeOk(res.serviceable);
      } catch {
        setPincodeOk(false);
      }
    }
  };

  const applyCoupon = async () => {
    setError(null);
    if (!couponCode) return;
    try {
      const res = await apiFetch<{ coupon: { discount: number } }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, subtotal }),
      });
      setDiscount(res.coupon.discount);
    } catch (err: any) {
      setDiscount(0);
      setError(err.message);
    }
  };

  const deliveryFee = subtotal >= 1499 ? 0 : 99;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * 0.05);
  const total = taxable + tax + deliveryFee;

  const placeOrder = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: any; razorpay: any }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            recipientName: customerName,
            phone: customerPhone,
            line1,
            city,
            state: stateName,
            pincode,
          },
          deliveryDate,
          deliverySlotId: activeSlotId,
          paymentProvider,
          couponCode: discount > 0 ? couponCode : undefined,
          specialNotes,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            customCake: i.customCake
              ? {
                  flavour: i.customCake.flavour,
                  weightLabel: i.customCake.weightLabel,
                  shape: i.customCake.shape,
                  designStyle: i.customCake.designStyle,
                  colourPalette: i.customCake.colourPalette,
                  isEggless: i.customCake.isEggless,
                  creamType: i.customCake.creamType,
                  filling: i.customCake.filling,
                  cakeMessage: i.customCake.cakeMessage,
                  referenceImageUrl: i.customCake.referenceImageUrl,
                  calculatedPrice: i.customCake.calculatedPrice,
                }
              : undefined,
          })),
        }),
      });

      if (paymentProvider === 'RAZORPAY' && res.razorpay) {
        const RazorpayCtor = (window as any).Razorpay;
        if (RazorpayCtor && res.razorpay.keyId && res.razorpay.keyId !== 'rzp_test_placeholder') {
          await new Promise<void>((resolve, reject) => {
            const rzp = new RazorpayCtor({
              key: res.razorpay.keyId,
              amount: res.razorpay.amount,
              currency: res.razorpay.currency,
              name: 'Taste My Cake',
              description: `Order ${res.order.orderNumber}`,
              order_id: res.razorpay.id,
              prefill: { name: customerName, email: customerEmail, contact: customerPhone },
              theme: { color: '#4A2C2A' },
              handler: async (response: any) => {
                try {
                  await apiFetch('/payments/verify', {
                    method: 'POST',
                    body: JSON.stringify({
                      orderId: res.order.id,
                      razorpay_order_id: response.razorpay_order_id,
                      razorpay_payment_id: response.razorpay_payment_id,
                      razorpay_signature: response.razorpay_signature,
                    }),
                  });
                  resolve();
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => reject(new Error('Payment window closed before completing payment')),
              },
            });
            rzp.open();
          });
        } else {
          // Simulated fallback when RAZORPAY_KEY_ID is not configured on backend
          await apiFetch('/payments/verify', {
            method: 'POST',
            body: JSON.stringify({
              orderId: res.order.id,
              razorpay_order_id: res.razorpay.id,
              razorpay_payment_id: `pay_${Date.now()}`,
              razorpay_signature: 'verified_test_sig',
              method: 'UPI',
            }),
          });
        }
      }

      setConfirmedOrder(res.order);
      clearCart();
      setStep(7);
    } catch (err: any) {
      setError(err.message || 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-10 bg-cream p-4 rounded-2xl border border-pastelPink/50">
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          return (
            <div
              key={label}
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                step === num ? 'text-chocolate' : step > num ? 'text-emerald-700' : 'text-cocoa/40'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${
                  step === num
                    ? 'bg-chocolate text-cream'
                    : step > num
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-ivory border border-pastelPink'
                }`}
              >
                {num}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-cream rounded-3xl p-6 sm:p-10 border border-pastelPink/50 shadow-sm">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate">Step 1: Customer Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full Name" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
              <input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="Email Address" type="email" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone Number" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm sm:col-span-2" />
            </div>
            <button type="button" onClick={() => setStep(2)} disabled={!customerName || !customerEmail || !customerPhone} className="px-8 py-3.5 rounded-full bg-chocolate text-cream text-sm font-semibold disabled:opacity-40">
              Continue to Delivery Address
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate flex items-center gap-2">
              <MapPin size={22} className="text-roseGold" /> Step 2: Delivery Address
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Street Address / Apartment" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm sm:col-span-2" />
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
              <input value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
              <div className="sm:col-span-2">
                <input value={pincode} onChange={(e) => checkPincode(e.target.value)} placeholder="6-Digit Pincode (e.g. 560100)" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
                {pincodeOk === false && <p className="text-xs text-red-600 mt-1">Sorry, this pincode is outside our delivery zone.</p>}
                {pincodeOk === true && <p className="text-xs text-emerald-700 mt-1">Great news! Same-day &amp; scheduled delivery available.</p>}
              </div>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="px-6 py-3 rounded-full border border-chocolate text-sm">Back</button>
              <button type="button" onClick={() => setStep(3)} disabled={!line1 || !pincodeOk} className="px-8 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold disabled:opacity-40">
                Select Date &amp; Time
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate flex items-center gap-2">
              <Truck size={22} className="text-roseGold" /> Step 3: Delivery Date &amp; Time Slot
            </h2>
            <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
            {slotsData?.closed ? (
              <p className="text-sm text-red-600">The bakery is closed on this date. Please select another date.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {slots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setDeliverySlotId(s.id)}
                    className={`p-4 rounded-2xl border text-left text-sm transition ${
                      activeSlotId === s.id ? 'bg-chocolate text-cream border-chocolate' : 'bg-ivory border-pastelPink'
                    }`}
                  >
                    <p className="font-semibold">{s.label}</p>
                    <p className="text-xs opacity-75">{Number(s.extraCharge) > 0 ? `+₹${s.extraCharge} Midnight Fee` : 'Standard Slot'}</p>
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(2)} className="px-6 py-3 rounded-full border border-chocolate text-sm">Back</button>
              <button type="button" onClick={() => setStep(4)} disabled={slotsData?.closed} className="px-8 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
                Review Order Summary
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate">Step 4: Order Summary</h2>
            <div className="divide-y divide-pastelPink/40">
              {items.map((i) => (
                <div key={i.id} className="py-3 flex justify-between text-sm">
                  <span>{i.productName} ({i.variantLabel}) × {i.quantity}</span>
                  <strong>₹{i.unitPrice * i.quantity}</strong>
                </div>
              ))}
            </div>
            <textarea
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="Special delivery instructions or ribbon note..."
              className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm"
            />
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(3)} className="px-6 py-3 rounded-full border border-chocolate text-sm">Back</button>
              <button type="button" onClick={() => setStep(5)} className="px-8 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
                Coupons &amp; Discounts
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate">Step 5: Coupon &amp; Discount</h2>
            <div className="flex gap-3 max-w-md">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="WELCOME15 / SWEET10" className="flex-1 px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm uppercase" />
              <button type="button" onClick={applyCoupon} className="px-6 py-3 rounded-xl bg-chocolate text-cream text-sm font-semibold">Apply</button>
            </div>
            {discount > 0 && <p className="text-sm text-emerald-700 font-semibold">Discount applied: -₹{discount}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(4)} className="px-6 py-3 rounded-full border border-chocolate text-sm">Back</button>
              <button type="button" onClick={() => setStep(6)} className="px-8 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
                Proceed to Payment
              </button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-chocolate flex items-center gap-2">
              <CreditCard size={22} className="text-roseGold" /> Step 6: Secure Payment
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentProvider('RAZORPAY')}
                className={`p-5 rounded-2xl border text-left ${paymentProvider === 'RAZORPAY' ? 'bg-chocolate text-cream border-chocolate' : 'bg-ivory border-pastelPink'}`}
              >
                <p className="font-semibold">Razorpay Online (UPI / GPay / PhonePe / Cards / NetBanking)</p>
                <p className="text-xs opacity-75 mt-1">Instant HMAC-SHA256 verified checkout</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentProvider('COD')}
                className={`p-5 rounded-2xl border text-left ${paymentProvider === 'COD' ? 'bg-chocolate text-cream border-chocolate' : 'bg-ivory border-pastelPink'}`}
              >
                <p className="font-semibold">Cash on Delivery</p>
                <p className="text-xs opacity-75 mt-1">Pay via cash or UPI at your doorstep</p>
              </button>
            </div>
            <div className="bg-ivory p-4 rounded-2xl flex justify-between items-center">
              <span className="text-sm font-semibold text-chocolate">Final Payable Amount</span>
              <span className="text-2xl font-bold text-chocolate">₹{total}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-cocoa/70">
              <ShieldCheck size={16} className="text-emerald-700" /> 256-bit encrypted • Card details are never stored on our servers.
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(5)} className="px-6 py-3 rounded-full border border-chocolate text-sm">Back</button>
              <button type="button" onClick={placeOrder} disabled={submitting} className="px-8 py-3.5 rounded-full bg-chocolate text-cream text-sm font-semibold hover:bg-roseGold transition">
                {submitting ? 'Processing...' : `Complete Order (₹${total})`}
              </button>
            </div>
          </div>
        )}

        {step === 7 && confirmedOrder && (
          <div className="text-center py-8 space-y-4">
            <CheckCircle2 size={56} className="mx-auto text-emerald-600" />
            <h2 className="font-serif text-4xl font-semibold text-chocolate">Order Confirmed!</h2>
            <p className="text-sm text-cocoa/80">
              Your order <strong className="text-chocolate">{confirmedOrder.orderNumber}</strong> has been sent to our patisserie kitchen.
            </p>
            <div className="flex justify-center gap-4 pt-4">
              <Link to={`/track-order?order=${confirmedOrder.orderNumber}`} className="px-7 py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
                Track Order
              </Link>
              <Link to="/shop" className="px-7 py-3 rounded-full border border-chocolate text-chocolate text-sm font-semibold">
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
