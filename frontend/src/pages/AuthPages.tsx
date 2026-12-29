import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(email, password);
      if (['ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'].includes(user.role)) navigate('/admin');
      else navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-cream rounded-3xl p-8 border border-pastelPink/60 shadow-lg space-y-6">
        <div className="text-center">
          <h1 className="font-serif text-4xl font-semibold text-chocolate">Welcome Back</h1>
          <p className="text-xs text-cocoa/70 mt-1">Sign in to your Taste My Cake account</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <button type="submit" className="w-full py-3.5 rounded-full bg-chocolate text-cream font-semibold text-sm hover:bg-roseGold transition">
            Sign In
          </button>
        </form>

        <div className="flex justify-between text-xs text-roseGold">
          <Link to="/forgot-password" className="hover:underline">Forgot Password?</Link>
          <Link to="/register" className="hover:underline font-semibold">Create Account</Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await register({ name, email, phone, password, referralCode: referralCode || undefined });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-cream rounded-3xl p-8 border border-pastelPink/60 shadow-lg space-y-6">
        <div className="text-center">
          <h1 className="font-serif text-4xl font-semibold text-chocolate">Join Taste My Cake</h1>
          <p className="text-xs text-cocoa/70 mt-1">Earn 50 welcome loyalty points on registration</p>
        </div>
        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone Number" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 chars)" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <input value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="Referral Code (Optional)" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <button type="submit" className="w-full py-3.5 rounded-full bg-chocolate text-cream font-semibold text-sm hover:bg-roseGold transition">
            Create Account
          </button>
        </form>
        <p className="text-center text-xs text-cocoa/70">
          Already have an account? <Link to="/login" className="text-roseGold font-semibold underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setMsg(res.message);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-cream rounded-3xl p-8 border border-pastelPink/60 shadow-lg space-y-5">
        <h1 className="font-serif text-3xl font-semibold text-chocolate">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Registered Email" className="w-full px-4 py-3 rounded-xl bg-ivory border border-pastelPink text-sm" />
          <button type="submit" className="w-full py-3 rounded-full bg-chocolate text-cream text-sm font-semibold">
            Send Reset Instructions
          </button>
        </form>
        {msg && <p className="text-xs text-emerald-700">{msg}</p>}
      </div>
    </div>
  );
}
