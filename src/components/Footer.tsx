import { useState } from 'react';
import { Briefcase, Award, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api';
import { BrandMark } from './BrandMark';
import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onSelectCategory: (slug: string) => void;
}

export function Footer({ onNavigate, onSelectCategory }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setStatus('success');
      setMsg(res.message);
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMsg(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  }

  return (
    <footer className="mt-16 border-t border-[#ECE8F4] dark:border-[#281F44] bg-[#FAF8FE] dark:bg-[#130E24] pb-20 lg:pb-0">
      {/* Benefit & Newsletter strip matching Reference 1 */}
      <div className="px-4 lg:px-7 py-7 border-b border-[#ECE8F4] dark:border-[#281F44]">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-center">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#EFEBF8] dark:bg-[#231B40] text-[#5B3A9E] dark:text-[#C5B0F5] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1733] dark:text-white">Curated Collections</p>
              <p className="text-xs text-[#6E6586] dark:text-[#A99EC4]">Handpicked styles &amp; tech</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#EFEBF8] dark:bg-[#231B40] text-[#5B3A9E] dark:text-[#C5B0F5] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1733] dark:text-white">Premium Quality</p>
              <p className="text-xs text-[#6E6586] dark:text-[#A99EC4]">Crafted with care &amp; warranty</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#EFEBF8] dark:bg-[#231B40] text-[#5B3A9E] dark:text-[#C5B0F5] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1733] dark:text-white">Style Inspiration</p>
              <p className="text-xs text-[#6E6586] dark:text-[#A99EC4]">Find your signature look</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#1F1733] dark:text-white">Be the first to know</p>
            <p className="text-[11px] text-[#6E6586] dark:text-[#A99EC4] mb-2">
              Exclusive updates &amp; seasonal offers
            </p>
            <form onSubmit={handleSubscribe} className="flex items-center">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 h-9 px-3.5 rounded-l-lg bg-white dark:bg-[#1E1736] border border-r-0 border-[#DFD8EE] dark:border-[#342958] text-xs text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                aria-label="Subscribe"
                className="h-9 px-3.5 rounded-r-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            {status === 'success' && (
              <p className="mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {msg}
              </p>
            )}
            {status === 'error' && (
              <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400">{msg}</p>
            )}
          </div>
        </div>
      </div>

      {/* Main footer links */}
      <div className="px-4 lg:px-7 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="inline-block">
            <BrandMark tone="dark" compact />
          </div>
          <p className="mt-3 text-xs text-[#6B6184] dark:text-[#A99EC4] leading-relaxed max-w-xs">
            Online Ordering &amp; Shopping Management System built with React, Express.js, and SQLite for seamless browsing, cart sync, and order tracking.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#281B54] dark:text-white mb-3">
            Categories
          </h3>
          <ul className="space-y-2 text-xs text-[#655B7E] dark:text-[#B3A8CE]">
            {['pakistani-fashion', 'indian-fashion', 'western-fashion', 'mobiles', 'electronics'].map((slug) => (
              <li key={slug}>
                <button
                  onClick={() => onSelectCategory(slug)}
                  className="hover:text-[#5B3A9E] dark:hover:text-white capitalize transition-colors cursor-pointer"
                >
                  {slug.replace(/-/g, ' ')}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#281B54] dark:text-white mb-3">
            Explore
          </h3>
          <ul className="space-y-2 text-xs text-[#655B7E] dark:text-[#B3A8CE]">
            <li>
              <button onClick={() => onNavigate('mobiles')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer">
                Mobiles (iPhone &amp; Android)
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('shop')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer">
                All Products
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('cart')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer">
                Shopping Bag
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('dashboard')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer">
                My Orders &amp; Tracking
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('about')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer">
                College Project Docs &amp; Contact
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('admin')} className="hover:text-[#5B3A9E] dark:hover:text-white cursor-pointer font-semibold">
                Admin Console
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#281B54] dark:text-white mb-3">
            Project Info
          </h3>
          <p className="text-xs text-[#655B7E] dark:text-[#B3A8CE] leading-relaxed">
            Final Year College Project<br />
            Demo payments only — no real cards or UPI credentials are collected.
          </p>
          <p className="mt-3 text-xs font-semibold text-[#281B54] dark:text-[#E2D8FA]">
            Developed by Javeria Noor
          </p>
        </div>
      </div>

      <div className="px-4 lg:px-7 py-4 border-t border-[#ECE8F4] dark:border-[#281F44] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#7A7094] dark:text-[#9D92B8]">
        <span>© {new Date().getFullYear()} LUXORA · Online Ordering &amp; Shopping Management System.</span>
        <span>Crafted &amp; Developed by <strong className="font-semibold text-[#281B54] dark:text-white">Javeria Noor</strong></span>
      </div>
    </footer>
  );
}
