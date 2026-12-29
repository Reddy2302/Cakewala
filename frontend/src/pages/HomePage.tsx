import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Check, Clock, HeartHandshake, Leaf, Sparkles, Star } from 'lucide-react';
import { apiFetch } from '../services/api';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';

export function HomePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [reviewProductId, setReviewProductId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/categories'),
  });

  const { data: bestData } = useQuery({
    queryKey: ['products', 'best-sellers'],
    queryFn: () => apiFetch<{ products: Product[] }>('/products?bestSeller=true&limit=4'),
  });

  const { data: newData } = useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: () => apiFetch<{ products: Product[] }>('/products?newArrival=true&limit=4'),
  });

  const { data: featuredData } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => apiFetch<{ products: Product[] }>('/products?featured=true&limit=4'),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['public-reviews'],
    queryFn: () => apiFetch<{ reviews: any[] }>('/reviews/public'),
  });

  const categories = catData?.categories || [];
  const bestSellers = bestData?.products || [];
  const newArrivals = newData?.products || [];
  const featured = featuredData?.products || [];
  const publicReviews = reviewsData?.reviews || [];
  const reviewableCakes = bestSellers.length ? bestSellers : featured;

  const submitHomeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewStatus('');
    const targetId = reviewProductId || reviewableCakes[0]?.id;
    if (!targetId) return;
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: targetId,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setReviewComment('');
      setReviewStatus('Thank you! Your verified review is now live.');
      queryClient.invalidateQueries({ queryKey: ['public-reviews'] });
    } catch (err: any) {
      setReviewStatus(err.message || 'Unable to submit review.');
    }
  };

  return (
    <div className="space-y-20 pb-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFE8EE] via-[#FCF8F3] via-[#FFF1DF] to-[#FADADD] border-b border-pastelPink/60">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-gradient-to-br from-rose-300/40 to-amber-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-gradient-to-tl from-roseGold/35 to-pink-300/30 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-blush to-pastelPink/70 border border-roseGold/30 text-chocolate text-xs font-semibold tracking-wider uppercase shadow-sm">
              <Sparkles size={14} className="text-roseGold" />
              Freshly Baked Homemade Cakes • Doddathoguru, Bangalore
            </span>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-semibold text-chocolate leading-[1.06]">
              Homemade Cakes Baked with{' '}
              <span className="italic bg-gradient-to-r from-roseGold via-[#B55464] to-chocolate bg-clip-text text-transparent font-medium">
                Pure Love
              </span>{' '}
              &amp; Warmth
            </h1>
            <p className="text-base sm:text-lg text-cocoa/80 max-w-xl leading-relaxed">
              100% preservative-free, made-to-order homemade cakes crafted with rich Belgian chocolate, farm-fresh cream, and your favourite flavours—delivered fresh for every celebration.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-chocolate via-[#8C3B55] to-roseGold text-cream font-semibold text-sm hover:opacity-95 transition shadow-lg"
              >
                Shop Now <ArrowRight size={16} />
              </Link>
              <Link
                to="/customize"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-white to-[#FFF0F4] border-2 border-roseGold/40 text-chocolate font-semibold text-sm hover:from-blush/70 hover:to-amber-50 transition shadow-sm"
              >
                Design Custom Cake
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div className="aspect-[4/3] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-cream">
              <img
                src="https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?auto=format&fit=crop&w=1200&q=85"
                alt="Homemade Celebration Cake"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Explore Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Curated Collections</p>
            <h2 className="font-serif text-4xl font-semibold text-chocolate mt-1">Explore Categories</h2>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-chocolate hover:text-roseGold flex items-center gap-1">
            View All 18 <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.slice(0, 12).map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group bg-gradient-to-b from-white to-[#FFF1F5] rounded-2xl border border-pastelPink/50 p-3 text-center hover:shadow-xl hover:border-roseGold/60 hover:-translate-y-1 transition-all"
            >
              <div className="aspect-square rounded-xl overflow-hidden mb-3 bg-blush/20">
                <img
                  src={cat.imageUrl || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80'}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              </div>
              <h3 className="font-serif text-base font-semibold text-chocolate group-hover:text-roseGold transition">
                {cat.name}
              </h3>
            </Link>
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Most Loved</p>
            <h2 className="font-serif text-4xl font-semibold text-chocolate mt-1">Best-Selling Cakes</h2>
          </div>
          <Link to="/shop?sort=popular" className="text-sm font-semibold text-chocolate hover:text-roseGold">
            Shop Best Sellers →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Custom Cake Promotion */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.5rem] bg-gradient-to-r from-[#4A2C2A] via-[#7B334E] to-[#C88A7B] text-cream overflow-hidden grid lg:grid-cols-2 items-center shadow-2xl">
          <div className="p-10 lg:p-16 space-y-5">
            <span className="text-xs uppercase tracking-[0.25em] text-amber-200 font-semibold">
              Bespoke Patisserie Studio
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-semibold leading-tight">
              Dream It. Customize It. We Bake It.
            </h2>
            <p className="text-sm sm:text-base text-cream/85 leading-relaxed">
              Choose your sponge flavour, weight, tier shape, Swiss meringue or ganache finish, filling, colour palette, and upload a reference photo. See instant live pricing before checkout.
            </p>
            <Link
              to="/customize"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pastelPink via-blush to-amber-100 text-chocolate font-semibold text-sm hover:opacity-95 transition shadow-lg"
            >
              Launch Cake Customizer <Sparkles size={16} />
            </Link>
          </div>
          <div className="h-72 lg:h-full">
            <img
              src="https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=1000&q=80"
              alt="Custom Designer Cake"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured & New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div>
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Chef&apos;s Selection</p>
              <h2 className="font-serif text-4xl font-semibold text-chocolate mt-1">Featured &amp; New Arrivals</h2>
            </div>
            <Link to="/shop?sort=newest" className="text-sm font-semibold text-chocolate hover:text-roseGold">
              Explore New →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(newArrivals.length ? newArrivals : featured).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Today's Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#FADADD]/60 via-[#FFF3E6] to-[#F4C2C2]/60 border border-pastelPink rounded-3xl p-8 sm:p-10 grid md:grid-cols-3 gap-6 shadow-sm">
          <div className="bg-gradient-to-br from-cream to-[#FFF0F3] rounded-2xl p-6 border border-pink-200 shadow-sm hover:shadow-md transition">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-pink-100 text-[11px] font-bold text-[#B55464] uppercase">First Order</span>
            <h3 className="font-serif text-2xl font-semibold text-chocolate mt-2">WELCOME15</h3>
            <p className="text-xs text-cocoa/75 mt-2">15% off up to ₹400 on your first cake order above ₹500.</p>
          </div>
          <div className="bg-gradient-to-br from-cream to-[#FFF8EB] rounded-2xl p-6 border border-amber-200 shadow-sm hover:shadow-md transition">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-[11px] font-bold text-amber-800 uppercase">Sweet Privilege</span>
            <h3 className="font-serif text-2xl font-semibold text-chocolate mt-2">SWEET10</h3>
            <p className="text-xs text-cocoa/75 mt-2">10% instant savings on all celebration cakes above ₹1,000.</p>
          </div>
          <div className="bg-gradient-to-br from-cream to-[#F3FBF7] rounded-2xl p-6 border border-emerald-200 shadow-sm hover:shadow-md transition">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800 uppercase">Grand Celebrations</span>
            <h3 className="font-serif text-2xl font-semibold text-chocolate mt-2">FESTIVE250</h3>
            <p className="text-xs text-cocoa/75 mt-2">Flat ₹250 off on orders above ₹1,800 + Free Delivery.</p>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">The Taste My Cake Standard</p>
          <h2 className="font-serif text-4xl font-semibold text-chocolate mt-1">Why Guests Choose Us</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Award, title: 'Belgian Couverture', desc: 'Pure 70% Callebaut chocolate and Madagascar vanilla pods—zero compound.', bg: 'bg-amber-100 text-amber-800' },
            { icon: Leaf, title: '100% Eggless Options', desc: 'Ultra-moist artisanal eggless sponges crafted without compromise.', bg: 'bg-emerald-100 text-emerald-800' },
            { icon: Clock, title: 'Same-Day & Midnight', desc: 'Temperature-controlled delivery across scheduled & midnight slots.', bg: 'bg-pink-100 text-[#B55464]' },
            { icon: HeartHandshake, title: 'Bespoke Craftsmanship', desc: 'Every cake is hand-finished to order by Le Cordon Bleu trained chefs.', bg: 'bg-blush text-chocolate' },
          ].map((item) => (
            <div key={item.title} className="bg-cream rounded-3xl p-6 border border-pastelPink/50 text-center space-y-3 hover:shadow-lg transition">
              <div className={`w-12 h-12 mx-auto rounded-2xl ${item.bg} flex items-center justify-center`}>
                <item.icon size={22} />
              </div>
              <h3 className="font-serif text-xl font-semibold text-chocolate">{item.title}</h3>
              <p className="text-xs text-cocoa/75 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Customer Reviews & How to Review */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Verified Guest Feedback</p>
          <h2 className="font-serif text-4xl font-semibold text-chocolate mt-1">Customer Reviews</h2>
        </div>

        {publicReviews.length > 0 && (
          <div className="grid md:grid-cols-3 gap-6">
            {publicReviews.slice(0, 3).map((r: any) => (
              <div key={r.id} className="bg-gradient-to-br from-white to-[#FFF3F6] rounded-3xl p-7 border border-pastelPink/60 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1 text-amber-400">
                    {[...Array(r.rating)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                  </div>
                  <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <Check size={12} /> Verified Buyer
                  </span>
                </div>
                <p className="text-sm text-cocoa/80 italic leading-relaxed">&ldquo;{r.comment}&rdquo;</p>
                <div>
                  <p className="font-serif text-lg font-semibold text-chocolate">{r.user?.name}</p>
                  <p className="text-xs text-roseGold">{r.product?.name}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-8 bg-gradient-to-br from-white via-cream to-[#FFF1F5] rounded-3xl p-7 sm:p-9 border border-pastelPink/60 shadow-sm items-center">
          <div className="space-y-4">
            <span className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">How to Leave a Review</span>
            <h3 className="font-serif text-3xl font-semibold text-chocolate">Loved Your Homemade Cake?</h3>
            <ol className="space-y-2.5 text-sm text-cocoa/80 list-decimal list-inside">
              <li><strong>Sign in</strong> to your Taste My Cake customer account.</li>
              <li><strong>Order any cake</strong> from our shop or custom cake studio.</li>
              <li><strong>Rate &amp; share</strong> your experience right here or on the cake&apos;s page!</li>
            </ol>
          </div>

          <div className="bg-ivory/90 rounded-2xl p-6 border border-pastelPink/60">
            {user ? (
              <form onSubmit={submitHomeReview} className="space-y-3">
                <h4 className="font-serif text-xl font-semibold text-chocolate">Write a Verified Review</h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  <select
                    value={reviewProductId || reviewableCakes[0]?.id || ''}
                    onChange={(e) => setReviewProductId(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-white border border-pastelPink text-xs"
                  >
                    {reviewableCakes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-xl bg-white border border-pastelPink text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how your cake tasted and looked..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-pastelPink text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream text-xs font-semibold hover:opacity-95 transition"
                >
                  Submit Review
                </button>
                {reviewStatus && <p className="text-xs text-roseGold font-medium">{reviewStatus}</p>}
              </form>
            ) : (
              <div className="text-center space-y-3 py-4">
                <p className="text-sm text-cocoa/80">Sign in to review a cake you&apos;ve ordered from Taste My Cake.</p>
                <Link
                  to="/login"
                  className="inline-block px-7 py-3 rounded-full bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream text-xs font-semibold hover:opacity-95 transition"
                >
                  Sign In to Write a Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Instagram Gallery */}
      <section id="instagram" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">@tastemycake.bangalore</p>
          <h2 className="font-serif text-3xl font-semibold text-chocolate mt-1">Fresh From Our Atelier</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80',
            'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=600&q=80',
            'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=600&q=80',
            'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=600&q=80',
          ].map((src, i) => (
            <div key={i} className="aspect-square rounded-2xl overflow-hidden border border-pastelPink/40">
              <img src={src} alt="Taste My Cake Gallery" loading="lazy" className="w-full h-full object-cover hover:scale-105 transition duration-500" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
