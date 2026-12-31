import { useEffect, useState } from 'react';
import {
  User as UserIcon,
  Package,
  Truck,
  Heart,
  ShoppingBag,
  MapPin,
  Settings,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Sun,
  Moon,
  AlertCircle,
  Users,
} from 'lucide-react';
import { apiRequest, formatINR, getStageIndex, ORDER_STAGES } from '../api';
import {
  COUNTRIES,
  formatLocalPrice,
  getCountryByCode,
  type CountryOption,
} from '../data/countries';
import {
  cancelFirestoreOrder,
  FIRESTORE_SYNC_ENABLED,
  subscribeFirestoreUserOrders,
  updateFirestoreUserProfile,
} from '../firebase';
import { CountrySelector } from './CountrySelector';
import { LocationButton, type ReverseGeocodedAddress } from './LocationButton';
import { OrderTrackingIllustration } from './OrderTrackingIllustration';
import { ProductCard } from './ProductCard';
import type {
  Address,
  CartItem,
  DashboardTab,
  Order,
  Product,
  User,
  UserLocation,
} from '../types';

interface CustomerDashboardProps {
  user: User;
  activeTab: DashboardTab;
  country?: CountryOption;
  cartItems: CartItem[];
  wishlistProducts: Product[];
  wishlistIds: Set<number>;
  darkMode: boolean;
  onToggleDark: () => void;
  onTabChange: (tab: DashboardTab) => void;
  onUserUpdated: (u: User) => void;
  onLogout: () => void;
  onSwitchAccount?: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToCart: (p: Product, c: string, s: string) => void;
  onToggleWishlist: (id: number) => void;
  onOpenCartPage: () => void;
  onQuickView?: (product: Product) => void;
}

export function CustomerDashboard({
  user,
  activeTab,
  country = COUNTRIES[0],
  cartItems,
  wishlistProducts,
  wishlistIds,
  darkMode,
  onToggleDark,
  onTabChange,
  onUserUpdated,
  onLogout,
  onSwitchAccount,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onOpenCartPage,
  onQuickView,
}: CustomerDashboardProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  // International Profile form
  const [profName, setProfName] = useState(user.name);
  const [profPhone, setProfPhone] = useState(user.phone || '');
  const [profCountry, setProfCountry] = useState<CountryOption>(() =>
    getCountryByCode(user.country_code || 'IN')
  );
  const [profState, setProfState] = useState(user.state || '');
  const [profCity, setProfCity] = useState(user.city || '');
  const [profPostal, setProfPostal] = useState(user.postal_code || '');
  const [profAddress, setProfAddress] = useState(user.address || '');
  const [profLocation, setProfLocation] = useState<UserLocation | null>(user.location || null);
  const [profMsg, setProfMsg] = useState('');

  // Password form
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  // Address form (SQLite accounts)
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user.name);
  const [addrPhone, setAddrPhone] = useState(user.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');
  const [addrErr, setAddrErr] = useState('');

  const [selectedOrderNum, setSelectedOrderNum] = useState('');

  const isGoogleUser = FIRESTORE_SYNC_ENABLED && user.authProvider === 'google' && Boolean(user.uid);

  useEffect(() => {
    setProfName(user.name);
    setProfPhone(user.phone || '');
    setProfCountry(getCountryByCode(user.country_code || 'IN'));
    setProfState(user.state || '');
    setProfCity(user.city || '');
    setProfPostal(user.postal_code || '');
    setProfAddress(user.address || '');
    setProfLocation(user.location || null);
  }, [user]);

  useEffect(() => {
    setOrdersError('');
    if (isGoogleUser && user.uid) {
      setLoadingOrders(true);
      const unsub = subscribeFirestoreUserOrders(
        user.uid,
        (list) => {
          setOrders(list);
          if (list.length > 0) {
            setSelectedOrderNum((prev) => prev || list[0].order_number);
          }
          setLoadingOrders(false);
        },
        (errMsg) => {
          setOrdersError(
            errMsg.toLowerCase().includes('permission')
              ? 'Firestore permissions blocked order history. Please publish the updated firestore.rules in Firebase Console (online-earning-platform-26025).'
              : errMsg
          );
          setLoadingOrders(false);
        }
      );
      return unsub;
    }

    setLoadingOrders(true);
    Promise.all([
      apiRequest<{ orders: Order[] }>('/api/orders'),
      apiRequest<{ addresses: Address[] }>('/api/addresses'),
    ])
      .then(([ordRes, addrRes]) => {
        setOrders(ordRes.orders);
        setAddresses(addrRes.addresses);
        if (ordRes.orders.length > 0) {
          setSelectedOrderNum((prev) => prev || ordRes.orders[0].order_number);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [activeTab, isGoogleUser, user.uid]);

  const handleProfileLocationChange = (
    loc: UserLocation | null,
    suggested?: ReverseGeocodedAddress
  ) => {
    setProfLocation(loc);
    if (suggested) {
      if (suggested.address && !profAddress) setProfAddress(suggested.address);
      if (suggested.city && !profCity) setProfCity(suggested.city);
      if (suggested.state && !profState) setProfState(suggested.state);
      if (suggested.postalCode && !profPostal) setProfPostal(suggested.postalCode);
      if (suggested.countryCode) {
        const matched = COUNTRIES.find((c) => c.code === suggested.countryCode);
        if (matched) setProfCountry(matched);
      }
    }
  };

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfMsg('');
    try {
      if (isGoogleUser && user.uid) {
        await updateFirestoreUserProfile(user.uid, {
          name: profName,
          phone: profPhone,
          country: profCountry.name,
          countryCode: profCountry.code,
          dialCode: profCountry.dialCode,
          state: profState,
          city: profCity,
          postalCode: profPostal,
          address: profAddress,
          location: profLocation,
        });
        onUserUpdated({
          ...user,
          name: profName.trim(),
          phone: profPhone.trim(),
          country: profCountry.name,
          country_code: profCountry.code,
          dial_code: profCountry.dialCode,
          state: profState.trim(),
          city: profCity.trim(),
          postal_code: profPostal.trim(),
          address: profAddress.trim(),
          location: profLocation,
        });
        setProfMsg('Profile & delivery details saved securely to Firestore.');
      } else {
        const res = await apiRequest<{ user: User }>('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({
            name: profName,
            phone: profPhone,
            country: profCountry.name,
            country_code: profCountry.code,
            dial_code: profCountry.dialCode,
            state: profState,
            city: profCity,
            postal_code: profPostal,
            address: profAddress,
            location: profLocation,
          }),
        });
        onUserUpdated({ ...res.user, authProvider: 'local' });
        setProfMsg('Profile & delivery details saved.');
      }
    } catch (err) {
      setProfMsg(
        err instanceof Error
          ? err.message
          : 'Could not save profile changes. Please verify Firestore rules.'
      );
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ current_password: currPass, new_password: newPass }),
      });
      setPassMsg(res.message);
      setCurrPass('');
      setNewPass('');
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : 'Unable to update password.');
    }
  }

  async function cancelOrder(order: Order) {
    try {
      if (FIRESTORE_SYNC_ENABLED && (order.source === 'firestore' || isGoogleUser)) {
        await cancelFirestoreOrder(String(order.id));
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? { ...o, status: 'Cancelled' } : o))
        );
      } else {
        const res = await apiRequest<{ order: Order }>(`/api/orders/${order.id}/cancel`, {
          method: 'POST',
        });
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? { ...o, status: res.order.status } : o))
        );
      }
    } catch (err) {
      setProfMsg(err instanceof Error ? err.message : 'Unable to cancel order.');
    }
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrErr('');
    try {
      const res = await apiRequest<{ addresses: Address[] }>('/api/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          full_name: addrName,
          phone: addrPhone,
          street: addrStreet,
          city: addrCity,
          state: addrState,
          pin_code: addrPin,
          is_default: addresses.length === 0,
        }),
      });
      setAddresses(res.addresses);
      setShowAddAddr(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
    } catch (err) {
      setAddrErr(err instanceof Error ? err.message : 'Unable to save address.');
    }
  }

  const tabs: { id: DashboardTab; label: string; icon: typeof UserIcon }[] = [
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
    { id: 'tracking', label: 'Order Tracking', icon: Truck },
    { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
    {
      id: 'cart',
      label: `Shopping Bag (${cartItems.reduce((s, i) => s + i.quantity, 0)})`,
      icon: ShoppingBag,
    },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const trackedOrder = orders.find((o) => o.order_number === selectedOrderNum) || orders[0];

  return (
    <section className="px-3 sm:px-4 lg:px-7 py-6 animate-page-in">
      <div className="mb-6 flex items-center gap-4">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border-2 border-[#5B3A9E]/30 shrink-0"
          />
        ) : null}
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            {isGoogleUser ? 'Google Account · Firestore Synced' : 'Customer Account'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F1733] dark:text-white mt-0.5">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white dark:bg-[#1A142F] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] p-3 space-y-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onTabChange(t.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#5B3A9E] text-white'
                    : 'text-[#4F4668] dark:text-[#C5BCD9] hover:bg-[#F5F1FC] dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
          <div className="my-2 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
          {onSwitchAccount && (
            <button
              onClick={onSwitchAccount}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:bg-[#F5F1FC] dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" /> Switch Account
            </button>
          )}
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </aside>

        <div className="lg:col-span-9 space-y-5">
          {/* Quick Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {isGoogleUser ? (
              <>
                <div className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]">
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] font-medium">
                    Total Orders
                  </p>
                  <p className="text-2xl font-bold text-[#281B54] dark:text-white mt-1 tabular-nums">
                    {orders.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]">
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] font-medium">
                    Total Earnings
                  </p>
                  <p className="text-2xl font-bold text-[#281B54] dark:text-white mt-1 tabular-nums">
                    {formatINR(user.earnings ?? 0)}
                  </p>
                  <p className="text-[10px] text-[#8A7FA4] mt-0.5">Read-only</p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]">
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] font-medium">
                    Available Balance
                  </p>
                  <p className="text-2xl font-bold text-[#281B54] dark:text-white mt-1 tabular-nums">
                    {formatINR(user.balance ?? 0)}
                  </p>
                  <p className="text-[10px] text-[#8A7FA4] mt-0.5">Read-only</p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]">
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] font-medium">
                    Wishlist Items
                  </p>
                  <p className="text-2xl font-bold text-[#281B54] dark:text-white mt-1 tabular-nums">
                    {wishlistProducts.length}
                  </p>
                </div>
              </>
            ) : (
              [
                { label: 'Total Orders', value: orders.length },
                { label: 'Wishlist Items', value: wishlistProducts.length },
                { label: 'Saved Addresses', value: addresses.length },
                { label: 'Items in Bag', value: cartItems.reduce((s, i) => s + i.quantity, 0) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]"
                >
                  <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] font-medium">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-bold text-[#281B54] dark:text-white mt-1 tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))
            )}
          </div>

          {activeTab === 'profile' && (
            <form
              onSubmit={saveProfile}
              className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4 max-w-2xl"
            >
              <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                My Profile &amp; International Delivery Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    Email Address
                  </label>
                  <input
                    disabled
                    value={user.email}
                    className="w-full h-10 px-3 rounded-lg bg-[#F1EDF7] dark:bg-[#151028] border border-[#E2DAEF] dark:border-[#2C224A] text-sm text-[#7A7094]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <CountrySelector
                    label="Country"
                    value={profCountry.code}
                    onChange={setProfCountry}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    International Phone ({profCountry.dialCode})
                  </label>
                  <input
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder={`${profCountry.dialCode} local number`}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    {profCountry.postalLabel}
                  </label>
                  <input
                    value={profPostal}
                    onChange={(e) => setProfPostal(e.target.value)}
                    placeholder={profCountry.postalPlaceholder}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    State / Province
                  </label>
                  <input
                    value={profState}
                    onChange={(e) => setProfState(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    City
                  </label>
                  <input
                    value={profCity}
                    onChange={(e) => setProfCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#564D6E] dark:text-[#C5BCD9] mb-1">
                    Complete Delivery Address
                  </label>
                  <input
                    value={profAddress}
                    onChange={(e) => setProfAddress(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <LocationButton
                    value={profLocation}
                    onChange={handleProfileLocationChange}
                    compact
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
              {profMsg && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {profMsg}
                </p>
              )}
            </form>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                  Order History
                </h2>
                {isGoogleUser && (
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Live Firestore Sync
                  </span>
                )}
              </div>
              {ordersError && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{ordersError}</span>
                </div>
              )}
              {loadingOrders ? (
                <div className="h-32 rounded-xl bg-[#F3EFFA] dark:bg-[#21193A] animate-pulse" />
              ) : orders.length === 0 ? (
                <div className="p-8 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] text-center text-sm text-[#6E6488] dark:text-[#A99EC4]">
                  You haven&apos;t placed any orders yet.
                </div>
              ) : (
                orders.map((order) => {
                  const ordCountry = getCountryByCode(order.country_code || 'IN');
                  return (
                    <article
                      key={order.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2EEF8] dark:border-[#271F43]">
                        <div>
                          <p className="text-xs font-mono font-bold text-[#281B54] dark:text-white">
                            {order.order_number}
                          </p>
                          <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2]">
                            {ordCountry.flag} {order.country || ordCountry.name} · Est. Delivery:{' '}
                            {order.estimated_delivery} · {order.payment_method.toUpperCase()} (
                            {order.payment_status})
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded ${
                            order.status === 'Cancelled'
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-[#F0EBF9] text-[#4C2E92] dark:bg-[#32245E] dark:text-[#D3C1FF]'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex justify-between">
                            <span className="text-[#3D3354] dark:text-[#D5CBEB]">
                              {item.product_name} × {item.quantity}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {formatLocalPrice(item.unit_price * item.quantity, ordCountry)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F2EEF8] dark:border-[#271F43]">
                        <span className="text-sm font-bold text-[#1F1733] dark:text-white tabular-nums">
                          Total: {formatLocalPrice(order.total_amount, ordCountry)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedOrderNum(order.order_number);
                              onTabChange('tracking');
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
                          >
                            Track Order
                          </button>
                          {['Order Placed', 'Confirmed', 'Order Confirmed', 'Processing'].includes(
                            order.status
                          ) && (
                            <button
                              onClick={() => cancelOrder(order)}
                              className="px-3.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'tracking' && (
            <div className="p-6 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                  Order Tracking Status
                </h2>
                {orders.length > 0 && (
                  <select
                    value={trackedOrder?.order_number || ''}
                    onChange={(e) => setSelectedOrderNum(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs font-mono text-[#1F1733] dark:text-white"
                  >
                    {orders.map((o) => (
                      <option key={o.id} value={o.order_number}>
                        {o.order_number}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {!trackedOrder ? (
                <p className="text-sm text-[#6E6488] dark:text-[#A99EC4]">
                  Place an order to track its live delivery milestones here.
                </p>
              ) : trackedOrder.status === 'Cancelled' ? (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-xs text-rose-700 dark:text-rose-300">
                  Order <strong>{trackedOrder.order_number}</strong> has been cancelled.
                </div>
              ) : (
                <>
                  <p className="text-xs text-[#6B6184] dark:text-[#B5ABCF]">
                    Tracking{' '}
                    <strong className="font-mono text-[#281B54] dark:text-white">
                      {trackedOrder.order_number}
                    </strong>{' '}
                    · Expected delivery {trackedOrder.estimated_delivery}
                  </p>
                  <OrderTrackingIllustration
                    stageIndex={getStageIndex(trackedOrder.status)}
                    totalStages={ORDER_STAGES.length}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 pt-2">
                    {ORDER_STAGES.map((stage, idx) => {
                      const currentIdx = getStageIndex(trackedOrder.status);
                      const done = idx <= currentIdx;
                      return (
                        <div
                          key={stage}
                          className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2"
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              done
                                ? 'bg-[#5B3A9E] text-white'
                                : 'bg-[#EFEBF7] dark:bg-[#261E41] text-[#8E84A6]'
                            }`}
                          >
                            {idx + 1}
                          </div>
                          <div>
                            <p
                              className={`text-xs font-semibold leading-tight ${
                                done ? 'text-[#281B54] dark:text-white' : 'text-[#8E84A6]'
                              }`}
                            >
                              {stage}
                            </p>
                            <p className="text-[10px] text-[#7D7396] dark:text-[#9F94B9]">
                              {done ? (idx === currentIdx ? 'Current' : 'Completed') : 'Pending'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                My Wishlist
              </h2>
              {wishlistProducts.length === 0 ? (
                <div className="p-8 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] text-center text-sm text-[#6E6488] dark:text-[#A99EC4]">
                  Save your favorite products using the heart icon on any card.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                  {wishlistProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      country={country}
                      wishlisted={wishlistIds.has(p.id)}
                      onOpenProduct={onOpenProduct}
                      onAddToCart={onAddToCart}
                      onToggleWishlist={onToggleWishlist}
                      onQuickView={onQuickView}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'cart' && (
            <div className="p-6 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4">
              <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                Shopping Bag Summary
              </h2>
              {cartItems.length === 0 ? (
                <p className="text-sm text-[#6E6488] dark:text-[#A99EC4]">
                  Your shopping bag is currently empty.
                </p>
              ) : (
                <>
                  <div className="space-y-2 text-xs">
                    {cartItems.map((i) => (
                      <div
                        key={i.id}
                        className="flex justify-between py-2 border-b border-[#F2EEF8] dark:border-[#271F43]"
                      >
                        <span>
                          {i.name} × {i.quantity}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatLocalPrice(i.price * i.quantity, country)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={onOpenCartPage}
                    className="px-5 py-2.5 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Full Bag &amp; Checkout
                  </button>
                </>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F1733] dark:text-white">
                  Saved Addresses
                </h2>
                {!isGoogleUser && (
                  <button
                    onClick={() => setShowAddAddr((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                )}
              </div>

              {isGoogleUser && (
                <div className="p-4 rounded-xl bg-[#FAF8FE] dark:bg-[#19132E] border border-[#ECE8F4] dark:border-[#2C224A] text-xs text-[#5F5577] dark:text-[#C5BCD9]">
                  Manage your international delivery address and optional location directly in{' '}
                  <strong>My Profile</strong> — changes sync automatically to your Firestore profile.
                </div>
              )}

              {!isGoogleUser && showAddAddr && (
                <form
                  onSubmit={addAddress}
                  className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3"
                >
                  {addrErr && (
                    <p className="text-xs text-rose-600 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> {addrErr}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Label (Home / Hostel / Work)"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      placeholder="Full Name"
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      placeholder="International Phone"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      minLength={2}
                      maxLength={15}
                      placeholder="Postal / ZIP / PIN Code"
                      value={addrPin}
                      onChange={(e) => setAddrPin(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      placeholder="Street / Area"
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      placeholder="City"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                    <input
                      required
                      placeholder="State / Province"
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#281B54] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#281B54] dark:text-white">
                        {a.label} {a.is_default ? '· Default' : ''}
                      </span>
                      <button
                        onClick={async () => {
                          const res = await apiRequest<{ addresses: Address[] }>(
                            `/api/addresses/${a.id}`,
                            { method: 'DELETE' }
                          );
                          setAddresses(res.addresses);
                        }}
                        className="text-[#8E84A6] hover:text-rose-600 cursor-pointer"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5F5577] dark:text-[#C5BCD9] leading-relaxed">
                      {a.full_name} · {a.phone}
                      <br />
                      {a.street}
                      <br />
                      {a.city}, {a.state} — {a.pin_code}
                    </p>
                    {!a.is_default && (
                      <button
                        onClick={async () => {
                          const res = await apiRequest<{ addresses: Address[] }>(
                            `/api/addresses/${a.id}/default`,
                            { method: 'PATCH' }
                          );
                          setAddresses(res.addresses);
                        }}
                        className="text-[11px] font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer"
                      >
                        Set as default
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3">
                <h2 className="text-sm font-semibold text-[#1F1733] dark:text-white">Appearance</h2>
                <button
                  onClick={onToggleDark}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F5F1FC] dark:bg-[#241C42] text-xs font-semibold text-[#281B54] dark:text-white cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  Switch to {darkMode ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>

              {isGoogleUser ? (
                <div className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-2">
                  <h2 className="text-sm font-semibold text-[#1F1733] dark:text-white">
                    Google Account Security
                  </h2>
                  <p className="text-xs text-[#5F5577] dark:text-[#C5BCD9] leading-relaxed">
                    You signed in via Google ({user.email}). Your password, 2-step verification, and
                    recovery options are managed directly by your Google account.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={updatePassword}
                  className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3"
                >
                  <h2 className="text-sm font-semibold text-[#1F1733] dark:text-white">
                    Change Password
                  </h2>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    placeholder="Current password"
                    className="w-full h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Update Password
                  </button>
                  {passErr && <p className="text-xs text-rose-600">{passErr}</p>}
                  {passMsg && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">{passMsg}</p>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
