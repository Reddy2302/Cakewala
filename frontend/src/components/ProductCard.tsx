import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Scale, ShoppingBag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '../types';
import { useCart } from '../contexts/CartContext';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem, wishlistIds, toggleWishlist, compareList, toggleCompare } = useCart();
  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareList.some((p) => p.id === product.id);
  const imageUrl =
    product.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';

  const defaultVariant = product.variants?.[0];
  const price = Number(defaultVariant?.price ?? product.basePrice);
  const discountPrice = defaultVariant?.discountPrice
    ? Number(defaultVariant.discountPrice)
    : product.discountPrice
      ? Number(product.discountPrice)
      : null;

  const finalPrice = discountPrice ?? price;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      imageUrl,
      variantId: defaultVariant?.id || null,
      variantLabel: defaultVariant?.weightLabel || '500g',
      quantity: 1,
      unitPrice: finalPrice,
    });
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
      className="group bg-gradient-to-b from-white via-cream to-[#FFF1F4] rounded-3xl border border-pastelPink/60 overflow-hidden shadow-sm hover:shadow-xl hover:border-roseGold/60 transition-all flex flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-blush/20">
        <Link to={`/product/${product.slug}`}>
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isBestSeller && (
            <span className="px-2.5 py-1 rounded-full bg-chocolate text-cream text-[10px] font-semibold uppercase tracking-wider">
              Best Seller
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-roseGold text-white text-[10px] font-semibold uppercase tracking-wider">
              New
            </span>
          )}
          {product.isEggless && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
              100% Eggless
            </span>
          )}
        </div>

        {/* Action Overlay */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Toggle Wishlist"
            className={`p-2 rounded-full backdrop-blur-md transition ${
              isWishlisted ? 'bg-roseGold text-white' : 'bg-cream/90 text-chocolate hover:bg-blush'
            }`}
          >
            <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label="Quick View"
              className="p-2 rounded-full bg-cream/90 text-chocolate hover:bg-blush backdrop-blur-md transition"
            >
              <Eye size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleCompare(product)}
            aria-label="Compare"
            className={`p-2 rounded-full backdrop-blur-md transition ${
              isCompared ? 'bg-chocolate text-cream' : 'bg-cream/90 text-chocolate hover:bg-blush'
            }`}
          >
            <Scale size={15} />
          </button>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between bg-gradient-to-b from-cream to-blush/15">
        <div>
          <div className="flex items-center justify-between text-xs text-roseGold font-semibold mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-blush/60 text-chocolate">{product.category?.name || product.flavour}</span>
            <span className="inline-flex items-center gap-1 text-chocolate font-semibold">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              {Number(product.averageRating || 4.8).toFixed(1)} ({product.reviewCount})
            </span>
          </div>

          <Link to={`/product/${product.slug}`}>
            <h3 className="font-serif text-xl font-semibold text-chocolate group-hover:text-roseGold transition line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-cocoa/70 mt-1 line-clamp-2">{product.shortDescription}</p>
        </div>

        <div className="mt-4 pt-3 border-t border-pastelPink/30 flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-chocolate">₹{finalPrice}</span>
            {discountPrice && (
              <span className="text-xs text-cocoa/50 line-through ml-1.5">₹{price}</span>
            )}
            <span className="block text-[10px] text-cocoa/60">{defaultVariant?.weightLabel || '500g'}</span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-chocolate via-[#7A3E48] to-roseGold text-cream text-xs font-semibold hover:from-roseGold hover:to-chocolate transition shadow-md"
          >
            <ShoppingBag size={14} /> Add
          </button>
        </div>
      </div>
    </motion.div>
  );
}
