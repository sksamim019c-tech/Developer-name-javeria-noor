import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Database, Layers, BookOpen, ShieldCheck, Send } from 'lucide-react';
import { apiRequest } from '../api';

export function AboutDocsView() {
  const [docTab, setDocTab] = useState<'overview' | 'architecture' | 'testing' | 'viva'>('overview');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [contactMsg, setContactMsg] = useState('');

  async function handleContact(e: React.FormEvent) {
    e.preventDefault();
    setContactStatus('loading');
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setContactStatus('success');
      setContactMsg(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setContactStatus('error');
      setContactMsg(err instanceof Error ? err.message : 'Unable to send message.');
    }
  }

  return (
    <div className="px-4 lg:px-7 py-6 space-y-12 animate-page-in">
      {/* About Hero */}
      <section className="rounded-2xl bg-[#281B54] text-white p-8 sm:p-10 relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D7CBF2] font-semibold">
            College Final Project · Documentation &amp; About
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium mt-2 leading-tight">
            Online Ordering &amp; Shopping Management System
          </h1>
          <p className="mt-3 text-sm text-[#DDD5F2] leading-relaxed">
            SEFA Bazaar is a full-stack commercial-grade e-commerce storefront engineered to demonstrate secure customer authentication, relational SQLite persistence, real-time filtering, coupon calculation, simulated checkout, and end-to-end order tracking.
          </p>
          <p className="mt-4 text-xs font-semibold tracking-wide text-[#F3ECFF]">
            Developed by Javeria Noor · React + TypeScript + Express.js + SQLite
          </p>
        </div>
      </section>

      {/* College Project Documentation Tabs */}
      <section className="bg-white dark:bg-[#1A142F] rounded-2xl border border-[#ECE8F4] dark:border-[#2C224A] p-6">
        <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-[#F0ECF7] dark:border-[#2A2048]">
          {[
            { id: 'overview', label: 'Abstract & Objectives', icon: BookOpen },
            { id: 'architecture', label: 'Architecture & ER Diagram', icon: Database },
            { id: 'testing', label: 'Modules & Testing', icon: ShieldCheck },
            { id: 'viva', label: 'Viva Q&A', icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setDocTab(t.id as typeof docTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  docTab === t.id
                    ? 'bg-[#5B3A9E] text-white'
                    : 'bg-[#F5F2FA] dark:bg-[#231B40] text-[#4E4466] dark:text-[#CFC5E8] hover:bg-[#EAE3F6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-[#463D5E] dark:text-[#C5BCD9]">
          {docTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mb-2">Project Abstract</h2>
                <p className="text-xs leading-relaxed">
                  The Online Ordering &amp; Shopping Management System delivers an end-to-end digital retail platform across 8 lifestyle categories and 32 seeded products. Customers browse with real-time search suggestions, manage wishlists and persistent carts backed by SQLite, redeem coupon codes, complete simulated COD/UPI/Card checkouts, and track orders through 6 delivery stages.
                </p>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mt-5 mb-2">Problem Statement</h2>
                <p className="text-xs leading-relaxed">
                  Conventional small retail storefronts often rely on manual order tracking, static catalogs, and disconnected inventory counts. This project eliminates manual errors through server-side price calculation, atomic SQLite stock decrements, structured customer accounts, and instant order confirmation receipts.
                </p>
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mb-2">Project Objectives</h2>
                <ul className="space-y-1.5 text-xs list-disc pl-5">
                  <li>Deliver a responsive light/dark e-commerce UI optimized for mobile, tablet, and desktop.</li>
                  <li>Implement scrypt password hashing, hashed session tokens, and SQLite foreign-key integrity.</li>
                  <li>Support real-time multi-criteria search, filtering (category, price, rating), and sorting.</li>
                  <li>Prevent client-side price tampering by recomputing discounts, coupons, and totals on the server.</li>
                  <li>Provide a complete Customer Dashboard with profile, orders, tracking, wishlist, and addresses.</li>
                </ul>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mt-5 mb-2">System &amp; Hardware Requirements</h2>
                <p className="text-xs leading-relaxed">
                  <strong>Software:</strong> Node.js 20+, Express.js 4, SQLite (better-sqlite3), React 19, Vite, Tailwind CSS v4, modern Chromium/Safari/Firefox browser.<br />
                  <strong>Hardware:</strong> Dual-core CPU, 4 GB RAM, 500 MB free disk space (runs smoothly on standard student laptops and mobile viewports).
                </p>
              </div>
            </div>
          )}

          {docTab === 'architecture' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mb-3">
                  Three-Tier System Architecture &amp; Data Flow
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958]">
                    <p className="font-semibold text-[#281B54] dark:text-white">1. Presentation Tier</p>
                    <p className="mt-1">React 19 + TypeScript + Tailwind CSS v4 storefront with responsive sidebar, hero carousel, catalog filters, cart drawer, and customer dashboard.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958]">
                    <p className="font-semibold text-[#281B54] dark:text-white">2. Application / API Tier</p>
                    <p className="mt-1">Express.js REST API with Zod schema validation, scrypt password hashing, CSRF checks, rate limiting, and server-side checkout pricing.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958]">
                    <p className="font-semibold text-[#281B54] dark:text-white">3. Persistence Tier</p>
                    <p className="mt-1">SQLite relational database (`data/luxora.db`) with WAL mode, foreign keys enabled, parameterized queries, and transactional order placement.</p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white mb-3">
                  Database Entity-Relationship (ER) Overview
                </h2>
                <div className="overflow-x-auto bg-[#FAF8FE] dark:bg-[#151028] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] p-4">
                  <svg viewBox="0 0 820 260" className="w-full min-w-[640px] h-auto" xmlns="http://www.w3.org/2000/svg">
                    {/* Relationship Lines */}
                    <line x1="160" y1="60" x2="290" y2="60" stroke="#7E67A8" strokeWidth="2" />
                    <line x1="160" y1="120" x2="290" y2="180" stroke="#7E67A8" strokeWidth="2" />
                    <line x1="450" y1="60" x2="580" y2="60" stroke="#7E67A8" strokeWidth="2" />
                    <line x1="450" y1="180" x2="580" y2="180" stroke="#7E67A8" strokeWidth="2" />
                    <line x1="660" y1="90" x2="660" y2="150" stroke="#7E67A8" strokeWidth="2" strokeDasharray="4 4" />
                    {/* Boxes */}
                    {[
                      { x: 20, y: 20, title: 'users', fields: 'PK id · email · phone\npassword_hash · role' },
                      { x: 290, y: 20, title: 'orders', fields: 'PK id · order_number\nFK user_id · total · status' },
                      { x: 580, y: 20, title: 'order_items', fields: 'PK id · FK order_id\nFK product_id · qty · price' },
                      { x: 20, y: 140, title: 'categories', fields: 'PK id · slug · name\nicon · sort_order' },
                      { x: 290, y: 140, title: 'products', fields: 'PK id · sku · FK category_id\nprice · stock · rating' },
                      { x: 580, y: 140, title: 'cart & wishlist', fields: 'FK user_id · FK product_id\nquantity · color · size' },
                    ].map((box) => (
                      <g key={box.title} transform={`translate(${box.x}, ${box.y})`}>
                        <rect width="160" height="84" rx="8" fill="#FFFFFF" stroke="#5B3A9E" strokeWidth="1.8" />
                        <rect width="160" height="26" rx="8" fill="#281B54" />
                        <text x="80" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                          {box.title}
                        </text>
                        {box.fields.split('\n').map((line, i) => (
                          <text key={line} x="12" y={48 + i * 18} fill="#3A3152" fontSize="10.5" fontFamily="monospace">
                            {line}
                          </text>
                        ))}
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            </div>
          )}

          {docTab === 'testing' && (
            <div className="space-y-4 text-xs">
              <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">Core Module Descriptions &amp; Test Cases</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E0F2] dark:border-[#342958] text-[#281B54] dark:text-white">
                      <th className="py-2.5 pr-4">Module</th>
                      <th className="py-2.5 pr-4">Verification Scenario</th>
                      <th className="py-2.5">Expected Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECF7] dark:divide-[#281F44]">
                    {[
                      ['Authentication', 'Register, Login, Logout, Reset Password', 'Hashed password stored via scrypt; HttpOnly cookie issued.'],
                      ['Catalog & Filter', 'Search suggestion, Category, Min/Max Price, Sort', 'SQLite returns accurate filtered subset with instant UI updates.'],
                      ['Shopping Bag', 'Add, increment, decrement, remove, apply LUXORA20', 'Server & UI recompute subtotal, discount, and free shipping.'],
                      ['Checkout', 'Submit delivery form with COD / Demo UPI / Card', 'Unique order number generated; stock decremented atomically.'],
                      ['Order Tracking', 'Open Customer Dashboard → Tracking / Cancel', '6-stage stepper displayed; cancelling restores stock count.'],
                    ].map(([mod, scenario, expected]) => (
                      <tr key={mod}>
                        <td className="py-2.5 pr-4 font-semibold text-[#281B54] dark:text-white whitespace-nowrap">{mod}</td>
                        <td className="py-2.5 pr-4">{scenario}</td>
                        <td className="py-2.5">{expected}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="pt-2">
                <strong>Future Scope:</strong> Real payment gateway integration, email/SMS dispatch notifications, AI-based product recommendations, multi-vendor support, and the separate role-protected Admin Management Console.
              </p>
              <p>
                <strong>Conclusion:</strong> SEFA Bazaar demonstrates how clean UI craftsmanship, strong backend validation, and relational database persistence come together to create a dependable online ordering experience.
              </p>
            </div>
          )}

          {docTab === 'viva' && (
            <div className="space-y-3 text-xs">
              {[
                {
                  q: 'Why did you choose SQLite for this college project?',
                  a: 'SQLite is zero-configuration, serverless, ACID-compliant, and stores all tables (users, products, orders, reviews, coupons) inside a single portable file (data/luxora.db) making college evaluation and deployment effortless.',
                },
                {
                  q: 'How are customer passwords protected against leaks?',
                  a: 'Passwords are never stored in plain text. Each password is hashed on the server using Node.js crypto.scrypt with a unique random 16-byte salt and verified using timing-safe comparison.',
                },
                {
                  q: 'How does the system prevent users from tampering with prices during checkout?',
                  a: 'The frontend only submits product IDs, quantities, and coupon codes. The Express backend queries actual product prices and stock from SQLite inside a transaction before computing the final payable amount.',
                },
                {
                  q: 'How is SQL injection prevented?',
                  a: 'Every database query uses parameterized prepared statements (? placeholders) via better-sqlite3, completely separating SQL logic from user input.',
                },
              ].map((item, i) => (
                <div key={item.q} className="p-4 rounded-xl bg-[#F8F6FC] dark:bg-[#221A3D]">
                  <p className="font-semibold text-[#281B54] dark:text-white">
                    Q{i + 1}. {item.q}
                  </p>
                  <p className="mt-1 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact Us Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            Get in Touch
          </p>
          <h2 className="font-display text-3xl font-medium text-[#1F1733] dark:text-white">
            Contact Us
          </h2>
          <p className="text-xs leading-relaxed text-[#5F5577] dark:text-[#B5ABCF]">
            Questions regarding orders, sizing, or this final year college project demonstration? Send a message and it will be saved directly to the SQLite database.
          </p>
          <div className="space-y-3 pt-2 text-xs text-[#3D3354] dark:text-[#D5CBEB]">
            <p className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5]" /> support@sefabazaar-demo.edu
            </p>
            <p className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5]" /> +91 98765 00123 (Demo Desk)
            </p>
            <p className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5]" /> Department of Computer Applications · Project Lab
            </p>
          </div>
        </div>

        <form
          onSubmit={handleContact}
          className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
          </div>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-full h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
          />
          <textarea
            required
            minLength={8}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message..."
            className="w-full p-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs resize-none"
          />
          <button
            type="submit"
            disabled={contactStatus === 'loading'}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> {contactStatus === 'loading' ? 'Sending...' : 'Send Message'}
          </button>
          {contactStatus === 'success' && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {contactMsg}
            </p>
          )}
          {contactStatus === 'error' && (
            <p className="text-xs text-rose-600">{contactMsg}</p>
          )}
        </form>
      </section>
    </div>
  );
}
