import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Search, ShoppingBag, Sparkles, User as UserIcon, Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { apiFetch } from '../services/api';

export function Navbar() {
  const { user, logout } = useAuth();
  const { totalCount, wishlistIds } = useCart();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ id: string; name: string; slug: string; basePrice: string }>>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ suggestions: any[] }>(`/search/suggestions?q=${encodeURIComponent(q)}`);
        setSuggestions(res.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchTerm.trim())}`);
      setShowSearch(false);
      setSuggestions([]);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-pastelPink/40">
      {/* Announcement Bar */}
      <div className="bg-gradient-to-r from-[#4A2C2A] via-[#8C3B55] via-[#C88A7B] to-[#6B2D42] text-cream text-xs py-2.5 px-4 text-center tracking-wide shadow-sm">
        <span className="text-amber-200 font-semibold">✨ Taste My Cake Privilege:</span> Complimentary delivery on orders above ₹1,499 • Use code{' '}
        <span className="font-bold text-white bg-white/15 px-2 py-0.5 rounded-full">WELCOME15</span> for 15% off your first cake
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 text-chocolate hover:bg-blush/40 rounded-full"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-300 via-pastelPink to-roseGold border border-white/60 flex items-center justify-center text-chocolate font-serif text-xl font-bold shadow-md group-hover:scale-105 transition">
            T
          </div>
          <div>
            <span className="font-serif text-2xl font-bold tracking-tight bg-gradient-to-r from-chocolate via-[#8C3B55] to-roseGold bg-clip-text text-transparent block leading-none">
              Taste My Cake
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-2 text-sm font-medium text-cocoa/80">
          {[
            { to: '/', label: 'Home', end: true },
            { to: '/shop', label: 'Shop Cakes' },
            { to: '/customize', label: 'Customize Cake', icon: true },
            { to: '/track-order', label: 'Track Order' },
            { to: '/about', label: 'Our Story' },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-4 py-2 rounded-full transition flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream font-semibold shadow-md'
                    : 'hover:bg-blush/50 hover:text-chocolate'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.icon && (
                    <Sparkles size={15} className={isActive ? 'text-amber-200' : 'text-roseGold'} />
                  )}
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSearch(!showSearch)}
              className="p-2.5 rounded-full hover:bg-blush/50 text-chocolate transition"
              aria-label="Search Cakes"
            >
              <Search size={19} />
            </button>
            {showSearch && (
              <div className="absolute right-0 mt-3 w-80 bg-cream border border-pastelPink/60 rounded-2xl shadow-xl p-3 z-50">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search Belgian chocolate, red velvet..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-pastelPink/60 bg-ivory focus:outline-none focus:border-roseGold"
                    autoFocus
                  />
                </form>
                {suggestions.length > 0 && (
                  <div className="mt-2 divide-y divide-pastelPink/30">
                    {suggestions.map((s) => (
                      <Link
                        key={s.id}
                        to={`/product/${s.slug}`}
                        onClick={() => setShowSearch(false)}
                        className="flex items-center justify-between py-2 px-2 hover:bg-blush/30 rounded-lg text-sm"
                      >
                        <span className="text-cocoa font-medium truncate">{s.name}</span>
                        <span className="text-roseGold font-semibold ml-2">₹{s.basePrice}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Link
            to="/dashboard?tab=wishlist"
            className="relative p-2.5 rounded-full hover:bg-blush/50 text-chocolate transition"
            aria-label="Wishlist"
          >
            <Heart size={19} />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-roseGold text-white text-[10px] flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            className="relative p-2.5 rounded-full hover:bg-blush/50 text-chocolate transition"
            aria-label="Shopping Cart"
          >
            <ShoppingBag size={19} />
            {totalCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-chocolate text-cream text-[11px] font-semibold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              {['ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'].includes(user.role) && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-chocolate text-cream text-xs font-medium hover:bg-cocoa transition"
                >
                  <ShieldCheck size={14} /> Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blush/70 text-chocolate text-xs font-semibold hover:bg-pastelPink transition"
              >
                <UserIcon size={14} />
                <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden md:inline text-xs text-cocoa/70 hover:text-chocolate underline"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2 rounded-full bg-gradient-to-r from-chocolate via-[#7A3E48] to-roseGold text-cream text-xs font-semibold hover:opacity-95 transition shadow-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="lg:hidden bg-cream border-t border-pastelPink/40 px-6 py-4 space-y-2 text-sm font-medium">
          {[
            { to: '/', label: 'Home', end: true },
            { to: '/shop', label: 'Shop Cakes' },
            { to: '/customize', label: 'Customize Cake' },
            { to: '/track-order', label: 'Track Order' },
            { to: '/about', label: 'Our Story' },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2 rounded-xl transition ${
                  isActive
                    ? 'bg-gradient-to-r from-chocolate via-[#7B334E] to-roseGold text-cream font-semibold'
                    : 'hover:bg-blush/40 text-chocolate'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  );
}
