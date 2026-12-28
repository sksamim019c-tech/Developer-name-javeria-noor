import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  Package,
  Globe,
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  COUNTRIES,
  formatLocalPrice,
  getCountryByCode,
  validateInternationalPhone,
  type CountryOption,
} from '../data/countries';
import { createFirestoreOrder, FIRESTORE_SYNC_ENABLED } from '../firebase';
import { CountrySelector } from './CountrySelector';
import { LocationButton, type ReverseGeocodedAddress } from './LocationButton';
import { ProductVisual } from './ProductVisual';
import type { Address, CartItem, Coupon, Order, User, UserLocation } from '../types';

interface CheckoutPageProps {
  user: User;
  items: CartItem[];
  appliedCoupon: Coupon | null;
  defaultCountry?: CountryOption;
  onOrderPlaced: (order: Order) => void;
  onBackToCart: () => void;
}

export function CheckoutPage({
  user,
  items,
  appliedCoupon,
  defaultCountry = COUNTRIES[0],
  onOrderPlaced,
  onBackToCart,
}: CheckoutPageProps) {
  const isGoogleUser = FIRESTORE_SYNC_ENABLED && user.authProvider === 'google' && Boolean(user.uid);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [country, setCountry] = useState<CountryOption>(() =>
    getCountryByCode(user.country_code || defaultCountry.code)
  );
  const [fullName, setFullName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [email, setEmail] = useState(user.email);
  const [street, setStreet] = useState(user.address || '');
  const [city, setCity] = useState(user.city || '');
  const [stateName, setStateName] = useState(user.state || '');
  const [pinCode, setPinCode] = useState(user.postal_code || '');
  const [location, setLocation] = useState<UserLocation | null>(user.location || null);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi' | 'card'>('cod');
  const [saveAddress, setSaveAddress] = useState(!isGoogleUser);
  const [upiDemo, setUpiDemo] = useState('demo@upi');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    if (isGoogleUser) return;
    apiRequest<{ addresses: Address[] }>('/api/addresses')
      .then((res) => {
        setSavedAddresses(res.addresses);
        const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
        if (def) {
          setFullName(def.full_name);
          setPhone(def.phone);
          setStreet(def.street);
          setCity(def.city);
          setStateName(def.state);
          setPinCode(def.pin_code);
        }
      })
      .catch(() => {});
  }, [isGoogleUser]);

  const handleLocationChange = (loc: UserLocation | null, suggested?: ReverseGeocodedAddress) => {
    setLocation(loc);
    if (suggested) {
      if (suggested.address && !street) setStreet(suggested.address);
      if (suggested.city && !city) setCity(suggested.city);
      if (suggested.state && !stateName) setStateName(suggested.state);
      if (suggested.postalCode && !pinCode) setPinCode(suggested.postalCode);
      if (suggested.countryCode) {
        const matched = COUNTRIES.find((c) => c.code === suggested.countryCode);
        if (matched) setCountry(matched);
      }
    }
  };

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const mrpTotal = items.reduce((s, i) => s + i.original_price * i.quantity, 0);
  const productSavings = Math.max(0, mrpTotal - subtotal);

  const freeThreshold = country.supported ? country.freeShippingAboveINR : 999;
  const baseShipping = country.supported ? country.shippingINR : 99;
  let couponDiscount = 0;
  let deliveryCharge = subtotal >= freeThreshold || subtotal === 0 ? 0 : baseShipping;

  if (appliedCoupon && subtotal >= appliedCoupon.min_order) {
    if (appliedCoupon.discount_type === 'percent') {
      const raw = Math.round((subtotal * appliedCoupon.discount_value) / 100);
      couponDiscount = appliedCoupon.max_discount > 0 ? Math.min(raw, appliedCoupon.max_discount) : raw;
    } else if (appliedCoupon.discount_type === 'flat') {
      couponDiscount = Math.min(subtotal, appliedCoupon.discount_value);
    } else if (appliedCoupon.discount_type === 'shipping') {
      deliveryCharge = 0;
    }
  }
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryCharge);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlightRef.current || submitting) return;
    setError('');

    if (!country.supported || country.code === 'OTHER') {
      setError('Delivery is currently unavailable to the selected country. Please select a supported destination.');
      return;
    }

    const phoneClean = phone.trim();
    const digitsOnly = phoneClean.replace(/^\+\d+\s*/, '');
    if (!validateInternationalPhone(digitsOnly || phoneClean, country) && phoneClean.replace(/\D/g, '').length < 7) {
      setError(`Please enter a valid phone number for ${country.name}.`);
      return;
    }

    const formattedPhone = phoneClean.startsWith('+')
      ? phoneClean
      : `${country.dialCode} ${phoneClean}`;

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      if (isGoogleUser && user.uid) {
        const orderNum = `LUX-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
        const deliveryWindow = country.code === 'IN' ? 4 : 8;
        const estDate = new Date(Date.now() + deliveryWindow * 24 * 60 * 60 * 1000).toLocaleDateString(
          'en-US',
          { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
        );
        const paymentStatus = paymentMethod === 'cod' ? 'Pay on Delivery' : 'Pending Verification';

        const created = await createFirestoreOrder({
          userId: user.uid,
          orderNumber: orderNum,
          customerName: fullName,
          phone: formattedPhone,
          email,
          country: country.name,
          countryCode: country.code,
          currency: country.currency,
          street,
          city,
          state: stateName,
          pinCode,
          location,
          notes,
          paymentMethod,
          paymentStatus,
          subtotal,
          productSavings,
          couponCode: appliedCoupon?.code ?? null,
          couponDiscount,
          deliveryCharge,
          totalAmount: grandTotal,
          estimatedDelivery: estDate,
          items: items.map((i, idx) => ({
            id: idx + 1,
            product_id: i.product_id,
            product_name: i.name,
            sku: i.sku,
            image_url: i.image_url,
            image_position: i.image_position,
            visual_kind: i.visual_kind,
            visual_accent: i.visual_accent,
            visual_bg: i.visual_bg,
            selected_color: i.selected_color,
            selected_size: i.selected_size,
            quantity: i.quantity,
            unit_price: i.price,
            original_price: i.original_price,
          })),
        });
        onOrderPlaced(created);
      } else {
        const res = await apiRequest<{ order: Order }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            customer_name: fullName,
            phone: formattedPhone,
            email,
            country: country.name,
            country_code: country.code,
            currency: country.currency,
            street,
            city,
            state: stateName,
            pin_code: pinCode,
            location,
            notes,
            payment_method: paymentMethod,
            coupon_code: appliedCoupon?.code ?? null,
            save_address: saveAddress,
            idempotency_key: idempotencyKeyRef.current,
            items: items.map((i) => ({
              product_id: i.product_id,
              quantity: i.quantity,
              selected_color: i.selected_color,
              selected_size: i.selected_size,
            })),
          }),
        });
        onOrderPlaced({ ...res.order, source: 'sqlite' });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      setError(
        isGoogleUser && msg.toLowerCase().includes('permission')
          ? 'Could not save your order to Firestore yet. Please publish the updated Firestore Security Rules in Firebase Console.'
          : msg
      );
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section className="px-3 sm:px-4 lg:px-7 py-6 animate-page-in">
      <button
        onClick={onBackToCart}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Shopping Bag
      </button>

      <div className="mb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
          {isGoogleUser ? 'Firebase Synced Checkout' : 'Final Step'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F1733] dark:text-white mt-0.5">
          International Secure Checkout
        </h1>
      </div>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {!country.supported && (
        <div className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Globe className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Delivery unavailable to {country.name}.</strong> {country.note}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Saved Address Quick Fill (SQLite users) */}
          {savedAddresses.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FAF8FE] dark:bg-[#19132E] border border-[#ECE8F4] dark:border-[#2C224A]">
              <p className="text-xs font-semibold text-[#281B54] dark:text-white mb-2.5">
                Quick Fill from Saved Addresses
              </p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.full_name);
                      setPhone(addr.phone);
                      setStreet(addr.street);
                      setCity(addr.city);
                      setStateName(addr.state);
                      setPinCode(addr.pin_code);
                    }}
                    className="px-3 py-2 rounded-lg bg-white dark:bg-[#231B40] border border-[#DFD8EE] dark:border-[#342958] hover:border-[#5B3A9E] text-left text-xs cursor-pointer"
                  >
                    <strong className="text-[#281B54] dark:text-white block">{addr.label}</strong>
                    <span className="text-[#6D6386] dark:text-[#A99EC4]">
                      {addr.city} — {addr.pin_code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Details */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4">
            <h2 className="text-sm font-semibold text-[#281B54] dark:text-white">
              International Delivery Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <CountrySelector
                  label="Delivery Country *"
                  value={country.code}
                  onChange={setCountry}
                />
                {country.supported && (
                  <p className="text-[11px] text-[#6B5D8A] dark:text-[#A99AC7] mt-1">
                    Estimated delivery: <strong>{country.deliveryDays}</strong> · Free shipping above{' '}
                    <strong>{formatLocalPrice(freeThreshold, country)}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  Phone Number ({country.dialCode}) *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={`${country.dialCode} local number`}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  Complete Street Address &amp; Landmark *
                </label>
                <input
                  required
                  minLength={5}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="House/Flat No., Street, Area"
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  City *
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Lahore, Dubai, London"
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  State / Province *
                </label>
                <input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State or Province"
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  {country.postalLabel} *
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={15}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder={country.postalPlaceholder}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm tabular-nums text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                  Order Notes (Optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery timing or gift note"
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>

              <div className="sm:col-span-2 pt-1">
                <LocationButton value={location} onChange={handleLocationChange} />
              </div>
            </div>

            {!isGoogleUser && (
              <label className="inline-flex items-center gap-2 text-xs text-[#564D6E] dark:text-[#C5BCD9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-[#5B3A9E] rounded"
                />
                Save this address to my account for faster future checkout
              </label>
            )}
          </div>

          {/* Simulated Payment Methods */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#281B54] dark:text-white">
                Payment Method
              </h2>
              <span className="text-[11px] text-[#7A6A9B] dark:text-[#B1A0D9] font-medium">
                Demo Mode · Simulated Only
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'cod', title: 'Cash on Delivery', sub: 'Pay at doorstep', icon: Banknote },
                { id: 'upi', title: 'UPI / Instant Demo', sub: 'Simulated receipt', icon: Smartphone },
                { id: 'card', title: 'Card Demo', sub: 'No real card used', icon: CreditCard },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id as 'cod' | 'upi' | 'card')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#5B3A9E] bg-[#F5F1FC] dark:bg-[#2B204B]'
                        : 'border-[#E6E0F2] dark:border-[#342958] hover:border-[#B6A5DB]'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${
                        active ? 'text-[#5B3A9E] dark:text-[#CBB8FA]' : 'text-[#7C7196]'
                      }`}
                    />
                    <p className="text-xs font-semibold text-[#1F1733] dark:text-white mt-2">
                      {opt.title}
                    </p>
                    <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2]">{opt.sub}</p>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'upi' && (
              <div className="p-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] text-xs space-y-2">
                <p className="text-[#4F4668] dark:text-[#C7BEE0]">
                  Enter a demo handle to simulate instant confirmation (no real bank transaction occurs):
                </p>
                <input
                  value={upiDemo}
                  onChange={(e) => setUpiDemo(e.target.value)}
                  className="w-full sm:w-64 h-9 px-3 rounded-lg bg-white dark:bg-[#19132E] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                />
              </div>
            )}
            {paymentMethod === 'card' && (
              <div className="p-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] text-xs text-[#4F4668] dark:text-[#C7BEE0] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#5B3A9E] dark:text-[#CBB8FA] shrink-0 mt-0.5" />
                <span>
                  For your safety, real card numbers are never collected. Clicking Place Order simulates an authorized demo receipt.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#281B54] dark:text-white">
              Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>
            <span className="text-xs font-semibold text-[#6A45AD] dark:text-[#C3AEF5]">
              {country.flag} {country.currency}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <ProductVisual
                  imageUrl={item.image_url}
                  imagePosition={item.image_position}
                  visualKind={item.visual_kind}
                  visualAccent={item.visual_accent}
                  visualBg={item.visual_bg}
                  alt={item.name}
                  className="w-12 h-12 rounded-lg shrink-0 border border-[#ECE8F4] dark:border-[#2E244D]"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#1F1733] dark:text-white truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2]">
                    Qty {item.quantity} {item.selected_color ? `· ${item.selected_color}` : ''}{' '}
                    {item.selected_size ? `· ${item.selected_size}` : ''}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#1F1733] dark:text-white">
                  {formatLocalPrice(item.price * item.quantity, country)}
                </span>
              </div>
            ))}
          </div>

          <dl className="pt-3 border-t border-[#ECE8F4] dark:border-[#2C224A] space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
              <dt>Subtotal</dt>
              <dd>{formatLocalPrice(subtotal, country)}</dd>
            </div>
            {productSavings > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <dt>Product Savings</dt>
                <dd>−{formatLocalPrice(productSavings, country)}</dd>
              </div>
            )}
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <dt>Coupon ({appliedCoupon?.code})</dt>
                <dd>−{formatLocalPrice(couponDiscount, country)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
              <dt>Shipping ({country.name})</dt>
              <dd>{!country.supported ? 'N/A' : deliveryCharge === 0 ? 'FREE' : formatLocalPrice(deliveryCharge, country)}</dd>
            </div>
            <div className="pt-3 border-t border-[#ECE8F4] dark:border-[#2C224A] flex justify-between text-lg font-bold text-[#1F1733] dark:text-white">
              <dt>Total Payable</dt>
              <dd>{formatLocalPrice(grandTotal, country)}</dd>
            </div>
            {country.code !== 'IN' && (
              <p className="text-[11px] text-[#7B6D99] dark:text-[#A495C4] text-right">
                Approx. ₹{Math.round(grandTotal).toLocaleString('en-IN')} INR
              </p>
            )}
          </dl>

          <button
            type="submit"
            disabled={submitting || !country.supported}
            className="w-full h-11 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-50 text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
          >
            {submitting
              ? 'Confirming Order...'
              : !country.supported
              ? 'Delivery Unavailable for Country'
              : `Place Order · ${formatLocalPrice(grandTotal, country)}`}
          </button>
        </aside>
      </form>
    </section>
  );
}

interface OrderConfirmationProps {
  order: Order;
  onTrackOrder: () => void;
  onContinueShopping: () => void;
}

export function OrderConfirmation({
  order,
  onTrackOrder,
  onContinueShopping,
}: OrderConfirmationProps) {
  const country = getCountryByCode(order.country_code || 'IN');

  return (
    <section className="px-3 sm:px-4 lg:px-7 py-10 animate-page-in">
      <div className="max-w-2xl mx-auto bg-white dark:bg-[#1A142F] rounded-2xl border border-[#ECE8F4] dark:border-[#2C224A] overflow-hidden shadow-sm">
        <div className="bg-[#281B54] px-6 py-8 text-center text-white">
          <div className="w-14 h-14 mx-auto rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D7CBF2] font-semibold">
            Order Received
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium mt-1">
            Order received — thank you, {order.customer_name.split(' ')[0]}!
          </h1>
          <p className="text-xs text-[#DCD3F2] mt-2">
            Order ID: <strong className="font-mono text-white">{order.order_number}</strong> · Status: <strong className="text-emerald-300">{order.status}</strong> · Est. Delivery: {order.estimated_delivery}
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FAF8FE] dark:bg-[#20183B] p-4 rounded-xl">
            <div>
              <p className="font-semibold text-[#281B54] dark:text-white mb-1">Shipping Address</p>
              <p className="text-[#5F5577] dark:text-[#C5BCD9] leading-relaxed">
                {order.customer_name}
                <br />
                {order.street}
                <br />
                {order.city}, {order.state} — {order.pin_code}
                <br />
                {country.flag} {order.country || country.name}
                <br />
                {order.phone}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#281B54] dark:text-white mb-1">Payment Details</p>
              <p className="text-[#5F5577] dark:text-[#C5BCD9] leading-relaxed">
                Method: <strong className="uppercase">{order.payment_method}</strong>
                <br />
                Status: {order.payment_status}
                <br />
                {order.payment?.transaction_ref && (
                  <>
                    Ref: <span className="font-mono">{order.payment.transaction_ref}</span>
                    <br />
                  </>
                )}
                Total:{' '}
                <strong className="tabular-nums text-[#1F1733] dark:text-white">
                  {formatLocalPrice(order.total_amount, country)}
                </strong>
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7D6E9C] dark:text-[#B1A0D9]">
              Items Ordered ({order.items.length})
            </h2>
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs py-2 border-b border-[#F2EEF8] dark:border-[#271F43]"
              >
                <span className="text-[#1F1733] dark:text-white font-medium">
                  {item.product_name} × {item.quantity}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatLocalPrice(item.unit_price * item.quantity, country)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={onTrackOrder}
              className="flex-1 h-11 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Package className="w-4 h-4" /> Track My Order
            </button>
            <button
              onClick={onContinueShopping}
              className="flex-1 h-11 rounded-lg border border-[#DFD8EE] dark:border-[#342958] text-[#281B54] dark:text-white text-xs font-semibold hover:bg-[#F5F1FC] dark:hover:bg-white/5 cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
