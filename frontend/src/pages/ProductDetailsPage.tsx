import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Heart, ShieldAlert, ShoppingBag, Sparkles, Star, ThermometerSnowflake } from 'lucide-react';
import { apiFetch } from '../services/api';
import { Product } from '../types';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { addItem, wishlistIds, toggleWishlist, trackViewed } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () =>
      apiFetch<{ product: Product; related: Product[]; frequentlyBought: Product[] }>(`/products/${slug}`),
    enabled: Boolean(slug),
  });

  const product = data?.product;

  useEffect(() => {
    if (product) {
      trackViewed(product);
      if (product.variants?.length && !selectedVariantId) {
        setSelectedVariantId(product.variants[0].id);
      }
    }
  }, [product?.id]);

  if (isLoading) return <div className="max-w-7xl mx-auto p-12 text-center">Loading cake details...</div>;
  if (!product) return <div className="max-w-7xl mx-auto p-12 text-center">Cake not found.</div>;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const price = Number(activeVariant?.price ?? product.basePrice);
  const discountPrice = activeVariant?.discountPrice
    ? Number(activeVariant.discountPrice)
    : product.discountPrice
      ? Number(product.discountPrice)
      : null;
  const finalPrice = discountPrice ?? price;

  const images = product.images?.length
    ? product.images
    : [{ id: '1', url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', sortOrder: 0 }];

  const handleAddToCart = (buyNow = false) => {
    addItem({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      imageUrl: images[0].url,
      variantId: activeVariant?.id || null,
      variantLabel: activeVariant?.weightLabel || '500g',
      quantity: 1,
      unitPrice: finalPrice,
    });
    if (buyNow) navigate('/checkout');
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, rating, comment }),
      });
      setComment('');
      setReviewMsg('Thank you! Your verified review has been published.');
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
    } catch (err: any) {
      setReviewMsg(err.message || 'Unable to submit review');
    }
  };

  const isWishlisted = wishlistIds.includes(product.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <div className="grid lg:grid-cols-2 gap-12">
        {/* Image Gallery + Zoom */}
        <div className="space-y-4">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="aspect-[4/3] rounded-[2rem] overflow-hidden bg-cream border border-pastelPink/50 cursor-zoom-in relative"
          >
            <img
              src={images[activeImage]?.url}
              alt={product.name}
              className={`w-full h-full object-cover transition-transform duration-500 ${
                zoomed ? 'scale-150' : 'scale-100'
              }`}
            />
            <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-cream/85 text-[11px] text-chocolate">
              {zoomed ? 'Click to reset zoom' : 'Click to zoom'}
            </span>
          </div>
          {images.length > 1 && (
            <div className="flex gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition ${
                    activeImage === idx ? 'border-chocolate' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold text-roseGold">
              <span>{product.category.name}</span>
              <span>•</span>
              <span>{product.isEggless ? '100% Eggless' : 'Classic Patisserie'}</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-chocolate mt-2">{product.name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1 text-amber-400">
                <Star size={15} fill="currentColor" />
                <span className="text-sm font-bold text-chocolate">{Number(product.averageRating).toFixed(1)}</span>
              </div>
              <span className="text-xs text-cocoa/60">({product.reviewCount} verified reviews)</span>
            </div>
          </div>

          <p className="text-sm text-cocoa/80 leading-relaxed">{product.description}</p>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-chocolate">₹{finalPrice}</span>
            {discountPrice && <span className="text-lg text-cocoa/50 line-through">₹{price}</span>}
          </div>

          {/* Weight Variants */}
          {product.variants.length > 0 && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-cocoa/70 block mb-2.5">
                Select Weight
              </label>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-5 py-2.5 rounded-full text-xs font-semibold border transition ${
                      activeVariant?.id === v.id
                        ? 'bg-chocolate text-cream border-chocolate'
                        : 'bg-cream text-chocolate border-pastelPink hover:bg-blush/40'
                    }`}
                  >
                    {v.weightLabel} — ₹{v.discountPrice ?? v.price}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleAddToCart(false)}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full bg-chocolate text-cream font-semibold text-sm hover:bg-roseGold transition shadow-lg"
            >
              <ShoppingBag size={17} /> Add to Cart
            </button>
            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              className="flex-1 min-w-[140px] py-4 px-6 rounded-full bg-pastelPink text-chocolate font-semibold text-sm hover:bg-blush transition"
            >
              Buy Now
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`p-4 rounded-full border transition ${
                isWishlisted ? 'bg-roseGold text-white border-roseGold' : 'bg-cream text-chocolate border-pastelPink'
              }`}
              aria-label="Wishlist"
            >
              <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          <Link
            to={`/customize?base=${encodeURIComponent(product.flavour)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-roseGold hover:underline"
          >
            <Sparkles size={14} /> Want custom colours, tiers, or a message? Customize this cake →
          </Link>

          {/* Ingredients, Allergens, Storage */}
          <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50 space-y-3 text-xs">
            {product.ingredientsSummary && (
              <div>
                <span className="font-semibold text-chocolate">Ingredients: </span>
                <span className="text-cocoa/80">{product.ingredientsSummary}</span>
              </div>
            )}
            {product.allergens && (
              <div className="flex items-start gap-2 text-amber-900">
                <ShieldAlert size={15} className="shrink-0 mt-0.5 text-roseGold" />
                <span><strong>Allergens:</strong> {product.allergens}</span>
              </div>
            )}
            {product.storageInstructions && (
              <div className="flex items-start gap-2 text-cocoa/80">
                <ThermometerSnowflake size={15} className="shrink-0 mt-0.5 text-roseGold" />
                <span>
                  <strong>Storage &amp; Shelf Life:</strong> {product.storageInstructions} ({product.shelfLife})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {data?.frequentlyBought && data.frequentlyBought.length > 0 && (
        <section>
          <h2 className="font-serif text-3xl font-semibold text-chocolate mb-6">Frequently Bought Together</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {data.frequentlyBought.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-serif text-3xl font-semibold text-chocolate">Customer Reviews</h2>
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map((r) => (
              <div key={r.id} className="bg-cream rounded-2xl p-5 border border-pastelPink/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-chocolate">{r.user.name}</span>
                  <span className="text-xs text-emerald-700 inline-flex items-center gap-1">
                    <Check size={12} /> Verified Purchase
                  </span>
                </div>
                <div className="flex gap-1 text-amber-400">
                  {[...Array(r.rating)].map((_, i) => <Star key={i} size={13} fill="currentColor" />)}
                </div>
                <p className="text-sm text-cocoa/80">{r.comment}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-cocoa/60">No reviews yet. Be the first verified guest to review this cake!</p>
          )}
        </div>

        <div className="bg-cream rounded-3xl p-6 border border-pastelPink/50 h-fit">
          <h3 className="font-serif text-2xl font-semibold text-chocolate mb-3">Write a Review</h3>
          {user ? (
            <form onSubmit={submitReview} className="space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-1">Rating</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-pastelPink bg-ivory text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Your Experience</label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share taste, freshness, and presentation..."
                  className="w-full px-3 py-2 rounded-xl border border-pastelPink bg-ivory text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-chocolate text-cream text-xs font-semibold hover:bg-roseGold transition"
              >
                Submit Review
              </button>
              {reviewMsg && <p className="text-xs text-roseGold">{reviewMsg}</p>}
            </form>
          ) : (
            <p className="text-xs text-cocoa/70">
              Please <Link to="/login" className="text-roseGold underline">sign in</Link> to leave a verified review.
            </p>
          )}
        </div>
      </section>

      {/* Related Products */}
      {data?.related && data.related.length > 0 && (
        <section>
          <h2 className="font-serif text-3xl font-semibold text-chocolate mb-6">You May Also Love</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
