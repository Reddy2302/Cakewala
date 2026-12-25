import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, Upload, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useCart } from '../contexts/CartContext';
import { Product } from '../types';

export function CustomizeCakePage() {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [flavour, setFlavour] = useState('Belgian Dark Chocolate');
  const [weightLabel, setWeightLabel] = useState<'500g' | '1kg' | '1.5kg' | '2kg' | '3kg'>('1kg');
  const [shape, setShape] = useState('Round');
  const [designStyle, setDesignStyle] = useState('Swiss Meringue Floral');
  const [colourPalette, setColourPalette] = useState('Pastel Pink & Rose Gold');
  const [isEggless, setIsEggless] = useState(true);
  const [creamType, setCreamType] = useState('Swiss Meringue Buttercream');
  const [filling, setFilling] = useState('Raspberry Compote');
  const [cakeMessage, setCakeMessage] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [deliveryTime, setDeliveryTime] = useState('Evening (4:00 PM - 7:00 PM)');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [calculatedPrice, setCalculatedPrice] = useState(2149);

  const { data: prodData } = useQuery({
    queryKey: ['products', 'custom-base'],
    queryFn: () => apiFetch<{ products: Product[] }>('/products?limit=1'),
  });

  useEffect(() => {
    apiFetch<{ calculatedPrice: number }>('/products/custom/calculate-price', {
      method: 'POST',
      body: JSON.stringify({
        weightLabel,
        flavour,
        shape,
        designStyle,
        creamType,
        filling,
        isEggless,
      }),
    })
      .then((res) => setCalculatedPrice(res.calculatedPrice))
      .catch(() => {});
  }, [weightLabel, flavour, shape, designStyle, creamType, filling, isEggless]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await apiFetch<{ url: string }>('/uploads/image', {
        method: 'POST',
        body: formData,
      });
      setReferenceImageUrl(res.url);
    } catch {
      alert('Failed to upload reference image. Ensure JPG/PNG/WEBP under 5MB.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddCustomCake = async () => {
    let baseProduct = prodData?.products?.[0];
    if (!baseProduct) {
      const res = await apiFetch<{ products: Product[] }>('/products?limit=1');
      baseProduct = res.products?.[0];
    }
    if (!baseProduct) return;

    addItem({
      productId: baseProduct.id,
      productName: `Custom ${flavour} Cake`,
      productSlug: baseProduct.slug,
      imageUrl:
        referenceImageUrl ||
        'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=900&q=80',
      variantId: null,
      variantLabel: `${weightLabel} • ${shape}`,
      quantity: 1,
      unitPrice: calculatedPrice,
      customCake: {
        flavour,
        weightLabel,
        shape,
        designStyle,
        colourPalette,
        isEggless,
        creamType,
        filling,
        cakeMessage,
        referenceImageUrl,
        deliveryDate,
        deliveryTime,
        calculatedPrice,
      },
    });
    navigate('/cart');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-roseGold font-semibold">
          <Sparkles size={14} /> Bespoke Cake Studio
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-chocolate mt-2">
          Design Your Custom Cake
        </h1>
        <p className="text-sm text-cocoa/75 mt-2">
          Personalize every layer, cream, colour, and message with live dynamic pricing.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-cream rounded-3xl p-6 sm:p-8 border border-pastelPink/50 space-y-6">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Flavour</label>
              <select value={flavour} onChange={(e) => setFlavour(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['Belgian Dark Chocolate', 'Madagascar Vanilla Bean', 'Red Velvet', 'Biscoff Salted Caramel', 'Hazelnut Praline', 'Strawberry Mascarpone'].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Weight</label>
              <select value={weightLabel} onChange={(e) => setWeightLabel(e.target.value as any)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['500g', '1kg', '1.5kg', '2kg', '3kg'].map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Shape</label>
              <select value={shape} onChange={(e) => setShape(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['Round', 'Heart', 'Square', 'Two-Tier Round', 'Tall Cylinder'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Design Style</label>
              <select value={designStyle} onChange={(e) => setDesignStyle(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['Swiss Meringue Floral', 'Minimalist Korean Pastel', 'Satin Fondant Couture', 'Two-Tier Gold Leaf', 'Chocolate Drip'].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Colour Palette</label>
              <input
                type="text"
                value={colourPalette}
                onChange={(e) => setColourPalette(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Cream Type</label>
              <select value={creamType} onChange={(e) => setCreamType(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['Swiss Meringue Buttercream', 'Belgian Chocolate Ganache', 'Whipped Chantilly', 'Mascarpone Cream Cheese'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Filling</label>
              <select value={filling} onChange={(e) => setFilling(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                {['Raspberry Compote', 'Hazelnut Praline Crunch', 'Salted Caramel', 'Fresh Strawberries', 'Dark Chocolate Truffle'].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 pt-6">
              <input
                id="eggless"
                type="checkbox"
                checked={isEggless}
                onChange={(e) => setIsEggless(e.target.checked)}
                className="w-4 h-4 accent-chocolate"
              />
              <label htmlFor="eggless" className="text-sm font-medium text-chocolate">
                100% Eggless Sponge (+₹100)
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Cake Inscription Message</label>
            <input
              type="text"
              maxLength={60}
              value={cakeMessage}
              onChange={(e) => setCakeMessage(e.target.value)}
              placeholder="e.g. Happy Birthday Aria!"
              className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Preferred Delivery Date</label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Preferred Time Slot</label>
              <select value={deliveryTime} onChange={(e) => setDeliveryTime(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm">
                <option>Morning (9:00 AM - 12:00 PM)</option>
                <option>Afternoon (12:00 PM - 3:00 PM)</option>
                <option>Evening (4:00 PM - 7:00 PM)</option>
                <option>Midnight Celebration (11:00 PM - 11:59 PM)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Upload Reference Image (Optional)</label>
            <label className="flex items-center justify-center gap-2 border-2 border-dashed border-pastelPink rounded-2xl p-5 cursor-pointer hover:bg-blush/20 transition text-sm text-chocolate">
              <Upload size={18} className="text-roseGold" />
              <span>{uploading ? 'Uploading...' : referenceImageUrl ? 'Reference Image Uploaded ✓' : 'Click to upload inspiration photo (JPG/PNG)'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Live Summary */}
        <div className="bg-chocolate text-cream rounded-3xl p-7 h-fit space-y-5 sticky top-28 shadow-xl">
          <h2 className="font-serif text-3xl font-semibold text-pastelPink">Your Custom Creation</h2>
          <div className="space-y-2.5 text-xs text-cream/85 border-y border-white/15 py-4">
            <p className="flex justify-between"><span>Flavour:</span> <strong className="text-white">{flavour}</strong></p>
            <p className="flex justify-between"><span>Weight &amp; Shape:</span> <strong className="text-white">{weightLabel} • {shape}</strong></p>
            <p className="flex justify-between"><span>Design:</span> <strong className="text-white">{designStyle}</strong></p>
            <p className="flex justify-between"><span>Colour:</span> <strong className="text-white">{colourPalette}</strong></p>
            <p className="flex justify-between"><span>Cream &amp; Filling:</span> <strong className="text-white">{creamType}</strong></p>
            <p className="flex justify-between"><span>Dietary:</span> <strong className="text-white">{isEggless ? 'Eggless' : 'Classic'}</strong></p>
            {cakeMessage && <p className="flex justify-between"><span>Message:</span> <strong className="text-pastelPink">&ldquo;{cakeMessage}&rdquo;</strong></p>}
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-sm text-cream/75">Estimated Total</span>
            <span className="text-4xl font-bold text-pastelPink">₹{calculatedPrice}</span>
          </div>

          <button
            type="button"
            onClick={handleAddCustomCake}
            className="w-full py-4 rounded-full bg-pastelPink text-chocolate font-bold text-sm hover:bg-blush transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={17} /> Add Custom Cake to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
