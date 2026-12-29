import React from 'react';
import { Link } from 'react-router-dom';
import { Award, ChefHat, Heart, Sparkles } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs uppercase tracking-[0.25em] text-roseGold font-semibold">Our Story</span>
        <h1 className="font-serif text-5xl sm:text-6xl font-semibold text-chocolate">
          Taste My Cakes – Homemade Cakes
        </h1>
        <p className="text-base text-cocoa/80 leading-relaxed">
          Welcome to Taste My Cakes – Homemade Cakes, where every cake tells a story of love, happiness, and sweetness. What started as a passion for baking has grown into a dream of creating beautiful, delicious homemade cakes for life&apos;s sweetest moments.
        </p>
        <p className="text-base text-cocoa/80 leading-relaxed">
          Every cake is freshly prepared with carefully selected ingredients, homemade goodness, and a special touch of love. From birthdays to anniversaries, we make every celebration unforgettable.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-10 items-center">
        <div className="rounded-[2rem] overflow-hidden shadow-xl border-4 border-cream">
          <img
            src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1000&q=80"
            alt="Chef Vibha — Head Pastry Chef at Taste My Cake"
            className="w-full h-96 object-cover"
          />
        </div>
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-roseGold font-semibold">Head Chef &amp; Founder: Chef Vibha</p>
          <h2 className="font-serif text-3xl font-semibold text-chocolate">Our Journey &amp; Baking Philosophy</h2>
          <p className="text-sm text-cocoa/80 leading-relaxed">
            Led by <strong>Chef Vibha</strong>, every sponge is baked in small batches each morning using organic stone-milled flour, Normandy-style cultured butter, and real fruit compotes simmered in-house. We never use artificial preservatives, premixes, or hydrogenated fats.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              { icon: Award, label: '70% Belgian Couverture' },
              { icon: ChefHat, label: 'Chef Vibha — Head Baker' },
              { icon: Heart, label: '100% Eggless Mastery' },
              { icon: Sparkles, label: 'Bespoke Sugar Artistry' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2.5 bg-cream p-3.5 rounded-2xl border border-pastelPink/40">
                <item.icon size={18} className="text-roseGold shrink-0" />
                <span className="text-xs font-semibold text-chocolate">{item.label}</span>
              </div>
            ))}
          </div>
          <div className="pt-4">
            <Link
              to="/shop"
              className="inline-block px-7 py-3.5 rounded-full bg-chocolate text-cream text-sm font-semibold hover:bg-roseGold transition"
            >
              Explore Our Cakes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
