import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, PackageCheck, Search } from 'lucide-react';
import { apiFetch } from '../services/api';

const ORDER_STAGES = [
  'PENDING',
  'CONFIRMED',
  'PAYMENT_COMPLETED',
  'PREPARING',
  'BAKING',
  'DECORATION',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export function TrackOrderPage() {
  const [params] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [queryOrder, setQueryOrder] = useState(params.get('order') || '');

  const { data, isLoading, error } = useQuery({
    queryKey: ['track-order', queryOrder],
    queryFn: () => apiFetch<{ order: any }>(`/orders/track/${encodeURIComponent(queryOrder)}`),
    enabled: Boolean(queryOrder),
    retry: false,
  });

  const order = data?.order;
  const currentIdx = order ? ORDER_STAGES.indexOf(order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-chocolate">Track Your Cake Order</h1>
        <p className="text-sm text-cocoa/70">Enter your order number (e.g. MC-20261225-XXXX) for real-time kitchen &amp; delivery updates.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQueryOrder(orderNumber.trim());
        }}
        className="flex gap-3 max-w-lg mx-auto"
      >
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (MC-...)"
          className="flex-1 px-5 py-3.5 rounded-full bg-cream border border-pastelPink text-sm"
        />
        <button type="submit" className="px-7 py-3.5 rounded-full bg-chocolate text-cream text-sm font-semibold flex items-center gap-2">
          <Search size={16} /> Track
        </button>
      </form>

      {isLoading && <p className="text-center text-sm">Checking patisserie kitchen...</p>}
      {error && <p className="text-center text-sm text-red-600">Order not found. Please verify your order number.</p>}

      {order && (
        <div className="bg-cream rounded-3xl p-8 border border-pastelPink/60 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pastelPink/40 pb-4">
            <div>
              <p className="text-xs text-roseGold font-semibold">Order Number</p>
              <h2 className="font-serif text-2xl font-semibold text-chocolate">{order.orderNumber}</h2>
            </div>
            <span className="px-4 py-1.5 rounded-full bg-blush text-chocolate text-xs font-bold">
              {order.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {ORDER_STAGES.map((stage, idx) => {
              const reached = currentIdx >= idx;
              return (
                <div
                  key={stage}
                  className={`p-3 rounded-2xl border flex items-center gap-2.5 text-xs ${
                    reached ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold' : 'bg-ivory border-pastelPink/40 text-cocoa/50'
                  }`}
                >
                  {reached ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <PackageCheck size={16} className="shrink-0" />}
                  <span>{stage.replace(/_/g, ' ')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
