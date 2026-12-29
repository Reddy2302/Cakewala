import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../services/api';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  suggestions?: Array<{ id: string; name: string; slug: string; basePrice: string }>;
}

export function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Bonjour! I am your Taste My Cake Concierge. Ask me for cake recommendations by occasion, eggless options, or delivery slots.',
    },
  ]);

  const sendMessage = async (e: React.FormEvent | null, quickText?: string) => {
    if (e) e.preventDefault();
    const raw = quickText ?? input;
    if (!raw.trim() || loading) return;
    const text = raw.trim();
    if (!quickText) setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setLoading(true);
    try {
      const res = await apiFetch<{ reply: string; suggestions?: any[] }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, suggestions: res.suggestions },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'I could not reach the patisserie concierge right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {open ? (
        <div className="w-80 sm:w-96 bg-cream border border-pastelPink rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
          <div className="bg-gradient-to-r from-[#4A2C2A] via-[#7B334E] to-[#C88A7B] text-cream px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-amber-200" />
              <div>
                <h4 className="font-serif text-base font-semibold">Cake Concierge</h4>
                <p className="text-[11px] text-amber-100">AI Cake &amp; Occasion Assistant</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Chat">
              <X size={18} />
            </button>
          </div>

          <div className="px-3 py-2 bg-ivory border-b border-pastelPink/40 flex flex-wrap gap-1.5">
            {['Eggless birthday cake', 'Custom cake', 'Delivery slots', 'Best sellers'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(null, q)}
                className="px-2.5 py-1 rounded-full bg-blush/60 hover:bg-pastelPink text-[10px] font-semibold text-chocolate transition"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory/60">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-chocolate text-cream'
                      : 'bg-cream border border-pastelPink/60 text-cocoa'
                  }`}
                >
                  {m.text}
                </div>
                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-full">
                    {m.suggestions.map((s) => (
                      <Link
                        key={s.id}
                        to={`/product/${s.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between bg-cream border border-pastelPink/50 rounded-xl px-3 py-2 text-xs hover:bg-blush/30 transition"
                      >
                        <span className="font-medium text-chocolate">{s.name}</span>
                        <span className="text-roseGold font-semibold">₹{s.basePrice}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-roseGold italic">Curating recommendations...</p>}
          </div>

          <form onSubmit={sendMessage} className="p-3 bg-cream border-t border-pastelPink/40 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Eggless birthday cake under ₹1500"
              className="flex-1 px-3 py-2 rounded-xl bg-ivory border border-pastelPink/60 text-xs focus:outline-none focus:border-roseGold"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-chocolate text-cream hover:bg-roseGold transition"
              aria-label="Send Message"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-gradient-to-r from-[#4A2C2A] via-[#7B334E] to-[#C88A7B] text-cream shadow-xl hover:opacity-95 transition text-sm font-semibold"
        >
          <MessageCircle size={18} className="text-amber-200" />
          <span className="hidden sm:inline">Cake Concierge</span>
        </button>
      )}
    </div>
  );
}
