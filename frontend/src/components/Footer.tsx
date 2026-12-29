import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiFetch } from '../services/api';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      const res = await apiFetch<{ message: string }>('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setStatus(res.message);
      setEmail('');
    } catch (err: any) {
      setStatus(err.message || 'Unable to subscribe right now.');
    }
  };

  return (
    <footer className="bg-gradient-to-br from-[#2B1816] via-[#4A2C2A] to-[#6B2D42] text-cream/90 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-pastelPink mb-3">Taste My Cake</h3>
          <p className="text-sm text-cream/75 leading-relaxed mb-4">
            Handcrafted luxury cakes, French entremets, and bespoke celebration centrepieces baked fresh daily with Belgian couverture and organic dairy.
          </p>
          <div className="flex items-center gap-3 text-pastelPink">
            <a href="#instagram" aria-label="Instagram" className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition">
              <Instagram size={16} />
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-cream mb-4">Boutique</h4>
          <ul className="space-y-2.5 text-sm text-cream/75">
            <li><Link to="/shop" className="hover:text-pastelPink transition">All Signature Cakes</Link></li>
            <li><Link to="/shop?category=birthday-cakes" className="hover:text-pastelPink transition">Birthday Collection</Link></li>
            <li><Link to="/shop?category=wedding-cakes" className="hover:text-pastelPink transition">Wedding Couture</Link></li>
            <li><Link to="/customize" className="hover:text-pastelPink transition">Custom Cake Studio</Link></li>
            <li><Link to="/about" className="hover:text-pastelPink transition">Our Story &amp; Philosophy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-cream mb-4">Concierge</h4>
          <ul className="space-y-3 text-sm text-cream/75">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="text-pastelPink shrink-0 mt-0.5" />
              <span>G-01, Sai Avenue, Near Narsimha Swami Temple, 1st-A Cross, Green House Layout, Doddathoguru, Electronic City Phase 1, Bangalore 560100</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone size={16} className="text-pastelPink shrink-0" />
              <span>+91 9008738206</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail size={16} className="text-pastelPink shrink-0" />
              <span>cakeberry963@gmail.com</span>
            </li>
            <li>
              <Link to="/track-order" className="text-pastelPink underline">Track Your Cake Order</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-cream mb-4">Newsletter</h4>
          <p className="text-sm text-cream/75 mb-3">
            Receive seasonal tasting invitations, birthday treats, and private patisserie offers.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-cream/50 focus:outline-none focus:border-pastelPink"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-pastelPink text-chocolate font-semibold hover:bg-blush transition"
              aria-label="Subscribe"
            >
              <Send size={16} />
            </button>
          </form>
          {status && <p className="text-xs text-pastelPink mt-2">{status}</p>}
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-cream/60">
        © {new Date().getFullYear()} Taste My Cake. All rights reserved. Crafted with Belgian Chocolate &amp; Love.
      </div>
    </footer>
  );
}
