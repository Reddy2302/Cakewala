import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Scale, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../contexts/CartContext';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const { compareList, toggleCompare, addItem } = useCart();

  const category = searchParams.get('category') || '';
  const eggless = searchParams.get('eggless') || '';
  const sort = searchParams.get('sort') || 'popular';
  const q = searchParams.get('q') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/categories'),
  });

  const queryStr = new URLSearchParams();
  if (category) queryStr.set('category', category);
  if (eggless) queryStr.set('eggless', eggless);
  if (sort) queryStr.set('sort', sort);
  if (q) queryStr.set('q', q);
  if (maxPrice) queryStr.set('maxPrice', maxPrice);
  queryStr.set('limit', '24');

  const { data, isLoading } = useQuery({
    queryKey: ['products', queryStr.toString()],
    queryFn: () => apiFetch<{ products: Product[]; pagination: any }>(`/products?${queryStr.toString()}`),
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const products = data?.products || [];
  const categories = catData?.categories || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Artisanal Catalogue</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-chocolate">
            {q ? `Search: "${q}"` : 'Signature Cakes & Patisserie'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-4 py-2.5 rounded-full bg-cream border border-pastelPink text-sm text-chocolate focus:outline-none"
          >
            <option value="popular">Best Selling</option>
            <option value="newest">Newest Arrivals</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        <aside className="space-y-6 bg-cream p-6 rounded-3xl border border-pastelPink/50 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-chocolate flex items-center gap-2">
              <Filter size={16} /> Filters
            </h2>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="text-xs text-roseGold underline"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Dietary</label>
            <div className="flex gap-2">
              {[
                { label: 'All', val: '' },
                { label: 'Eggless', val: 'true' },
                { label: 'Classic', val: 'false' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => updateParam('eggless', opt.val)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                    eggless === opt.val
                      ? 'bg-chocolate text-cream border-chocolate'
                      : 'bg-ivory text-cocoa border-pastelPink/60'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">
              Max Budget: {maxPrice ? `₹${maxPrice}` : 'Any'}
            </label>
            <input
              type="range"
              min={500}
              max={5000}
              step={250}
              value={maxPrice || 5000}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              className="w-full accent-chocolate"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-cocoa/70 block mb-2">Categories</label>
            <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => updateParam('category', '')}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition ${
                  !category ? 'bg-blush/60 text-chocolate font-semibold' : 'hover:bg-ivory text-cocoa/80'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateParam('category', cat.slug)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition flex justify-between ${
                    category === cat.slug
                      ? 'bg-blush/60 text-chocolate font-semibold'
                      : 'hover:bg-ivory text-cocoa/80'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-cocoa/50">{cat._count?.products ?? 0}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-80 rounded-3xl bg-blush/20 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-cream rounded-3xl p-12 text-center border border-pastelPink/40">
              <p className="font-serif text-2xl text-chocolate">No cakes matched your filters</p>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="mt-4 px-6 py-2.5 rounded-full bg-chocolate text-cream text-xs font-semibold"
              >
                View All Cakes
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-cream rounded-3xl max-w-2xl w-full overflow-hidden grid md:grid-cols-2 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-cream/90 text-chocolate z-10"
            >
              <X size={18} />
            </button>
            <img
              src={quickViewProduct.images?.[0]?.url}
              alt={quickViewProduct.name}
              className="w-full h-72 md:h-full object-cover"
            />
            <div className="p-6 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs text-roseGold font-semibold">{quickViewProduct.flavour}</span>
                <h3 className="font-serif text-2xl font-semibold text-chocolate mt-1">{quickViewProduct.name}</h3>
                <p className="text-xs text-cocoa/75 mt-2 leading-relaxed">{quickViewProduct.description}</p>
                <p className="text-2xl font-bold text-chocolate mt-4">
                  ₹{quickViewProduct.discountPrice ?? quickViewProduct.basePrice}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    addItem({
                      productId: quickViewProduct.id,
                      productName: quickViewProduct.name,
                      productSlug: quickViewProduct.slug,
                      imageUrl: quickViewProduct.images?.[0]?.url || '',
                      variantId: quickViewProduct.variants?.[0]?.id || null,
                      variantLabel: quickViewProduct.variants?.[0]?.weightLabel || '500g',
                      quantity: 1,
                      unitPrice: Number(quickViewProduct.discountPrice ?? quickViewProduct.basePrice),
                    });
                    setQuickViewProduct(null);
                  }}
                  className="flex-1 py-3 rounded-full bg-chocolate text-cream text-xs font-semibold hover:bg-roseGold transition"
                >
                  Add to Cart
                </button>
                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  className="px-5 py-3 rounded-full border border-chocolate text-chocolate text-xs font-semibold"
                >
                  Full Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Comparison Bar */}
      {compareList.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-24 sm:max-w-xl bg-chocolate text-cream rounded-2xl p-4 shadow-2xl z-40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5 text-pastelPink">
              <Scale size={14} /> Comparing {compareList.length}/3 Cakes
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {compareList.map((p) => (
              <div key={p.id} className="bg-white/10 rounded-xl p-2 text-[11px] relative">
                <button
                  type="button"
                  onClick={() => toggleCompare(p)}
                  className="absolute top-1 right-1 text-pastelPink"
                >
                  <X size={12} />
                </button>
                <p className="font-semibold truncate pr-3">{p.name}</p>
                <p className="text-pastelPink">₹{p.discountPrice ?? p.basePrice}</p>
                <p className="text-cream/70">{p.isEggless ? 'Eggless' : 'Classic'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
