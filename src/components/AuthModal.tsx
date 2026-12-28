import { useState } from 'react';
import { X, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, setAuthToken } from '../api';
import {
  ensureFirestoreUserProfile,
  FIRESTORE_SYNC_ENABLED,
  getFirebaseAuthErrorMessage,
  signInWithGooglePopup,
} from '../firebase';
import {
  COUNTRIES,
  getCountryByCode,
  validateInternationalPhone,
  type CountryOption,
} from '../data/countries';
import { BrandMark } from './BrandMark';
import { CountrySelector } from './CountrySelector';
import { LocationButton, type ReverseGeocodedAddress } from './LocationButton';
import type { User, UserLocation } from '../types';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  defaultCountryCode?: string;
  onClose: () => void;
  onAuthenticated: (user: User, source?: 'google' | 'local') => void;
  onAuthWarning?: (message: string) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  defaultCountryCode = 'IN',
  onClose,
  onAuthenticated,
  onAuthWarning,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState<CountryOption>(() => getCountryByCode(defaultCountryCode));
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [demoCode, setDemoCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!open) return null;

  const handleLocationChange = (loc: UserLocation | null, suggested?: ReverseGeocodedAddress) => {
    setLocation(loc);
    if (suggested) {
      if (suggested.address && !address) setAddress(suggested.address);
      if (suggested.city && !city) setCity(suggested.city);
      if (suggested.state && !stateName) setStateName(suggested.state);
      if (suggested.postalCode && !postalCode) setPostalCode(suggested.postalCode);
      if (suggested.countryCode) {
        const matched = COUNTRIES.find((c) => c.code === suggested.countryCode);
        if (matched) setCountry(matched);
      }
    }
  };

  async function handleGoogleSignIn() {
    if (!FIRESTORE_SYNC_ENABLED) {
      setError('Google cloud sign-in is paused while the primary LUXORA database is active. Please sign in or register with your email and password.');
      return;
    }
    setError('');
    setNotice('');
    setGoogleLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      let profileData: User = {
        id: fbUser.uid,
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
        email: fbUser.email || '',
        phone: fbUser.phoneNumber || '',
        photoURL: fbUser.photoURL || '',
        country: country.name,
        country_code: country.code,
        dial_code: country.dialCode,
        role: 'customer',
        authProvider: 'google',
        earnings: 0,
        balance: 0,
        created_at: new Date().toISOString(),
      };

      try {
        const { profile } = await ensureFirestoreUserProfile(fbUser);
        profileData = {
          ...profileData,
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          photoURL: profile.photoURL,
          country: profile.country,
          country_code: profile.countryCode,
          dial_code: profile.dialCode,
          state: profile.state,
          city: profile.city,
          postal_code: profile.postalCode,
          address: profile.address,
          location: profile.location,
          earnings: profile.earnings,
          balance: profile.balance,
        };
      } catch (fsErr) {
        const raw = fsErr instanceof Error ? fsErr.message : String(fsErr);
        console.error('Firestore profile sync warning:', raw);
        onAuthWarning?.(
          'Signed in with Google, but Firestore profile could not be saved yet. Publish firestore.rules in Firebase Console.'
        );
      }

      onAuthenticated(profileData, 'google');
      onClose();
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'register' && phone.trim()) {
      if (!validateInternationalPhone(phone, country)) {
        setError(
          `Please enter a valid ${country.name} phone number (${country.phoneMin}–${country.phoneMax} digits without country code).`
        );
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ user: User; token?: string }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        if (res.token) setAuthToken(res.token);
        onAuthenticated({ ...res.user, authProvider: 'local' }, 'local');
        onClose();
      } else if (mode === 'register') {
        const formattedPhone = phone.trim()
          ? phone.trim().startsWith('+')
            ? phone.trim()
            : `${country.dialCode} ${phone.trim()}`
          : '';
        const res = await apiRequest<{ user: User; token?: string }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            phone: formattedPhone,
            password,
            country: country.name,
            country_code: country.code,
            dial_code: country.dialCode,
            state: stateName,
            city,
            postal_code: postalCode,
            address,
            location,
          }),
        });
        if (res.token) setAuthToken(res.token);
        onAuthenticated({ ...res.user, authProvider: 'local' }, 'local');
        onClose();
      } else if (mode === 'forgot') {
        const res = await apiRequest<{ message: string; demo_reset_code?: string }>(
          '/api/auth/forgot-password',
          { method: 'POST', body: JSON.stringify({ email }) }
        );
        setNotice(res.message);
        if (res.demo_reset_code) {
          setDemoCode(res.demo_reset_code);
          setResetCode(res.demo_reset_code);
        }
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode, new_password: password }),
        });
        setNotice(res.message);
        setPassword('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-[#140D2A]/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative w-full ${
          mode === 'register' ? 'max-w-lg' : 'max-w-md'
        } max-h-[92vh] overflow-y-auto bg-white dark:bg-[#19132E] rounded-2xl shadow-2xl border border-[#ECE8F4] dark:border-[#2E244D] animate-toast`}
      >
        {/* Top Royal Header */}
        <div className="bg-[#281B54] px-6 py-5 text-white relative flex flex-col items-center">
          <button
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <BrandMark tone="light" compact />
          <p className="text-xs text-[#D5CAE9] mt-1.5 text-center">
            {mode === 'login' && 'Sign in to access orders, wishlist & saved bag'}
            {mode === 'register' && 'Worldwide registration · Order from 14+ supported countries'}
            {mode === 'forgot' && 'Generate a password reset verification code'}
            {mode === 'reset' && 'Set a new secure password for your account'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          {(mode === 'login' || mode === 'register') && (
            <div className="flex p-1 rounded-lg bg-[#F5F2FA] dark:bg-[#231B40] mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                    : 'text-[#6A6084] dark:text-[#B3A8CE]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                    : 'text-[#6A6084] dark:text-[#B3A8CE]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="mb-3.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {FIRESTORE_SYNC_ENABLED && (mode === 'login' || mode === 'register') && (
                <button
                  type="button"
                  onClick={() => handleGoogleSignIn()}
                  disabled={googleLoading || loading}
                  className="inline-flex items-center px-2.5 py-1 rounded bg-white dark:bg-[#231B40] border border-rose-200 dark:border-rose-500/40 text-[11px] font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-50 cursor-pointer"
                >
                  Try Google Sign-In Again
                </button>
              )}
            </div>
          )}
          {notice && (
            <div className="mb-3.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {notice}
                {demoCode && (
                  <strong className="block mt-1 font-mono tracking-wider">Code: {demoCode}</strong>
                )}
              </span>
            </div>
          )}

          {/* Continue with Google (only active when Firestore sync is explicitly enabled) */}
          {FIRESTORE_SYNC_ENABLED && (mode === 'login' || mode === 'register') && (
            <div className="mb-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full h-11 rounded-lg bg-white dark:bg-[#231B40] border border-[#DDD5EE] dark:border-[#3A2F63] hover:bg-[#F7F4FC] dark:hover:bg-[#2C2250] disabled:opacity-60 text-[#1F1733] dark:text-white text-xs font-semibold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
              </button>
              <div className="flex items-center gap-3 mt-3.5">
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#867C9E] dark:text-[#9E92BA] font-medium">
                  or with email
                </span>
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ayesha Khan"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <CountrySelector
                    label="Country *"
                    value={country.code}
                    onChange={setCountry}
                  />
                  {!country.supported && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                      {country.note}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    International Phone Number
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="h-10 px-3 rounded-lg bg-[#F0EBF9] dark:bg-[#2A2049] border border-[#E2DAEF] dark:border-[#342958] text-xs font-semibold text-[#3C2570] dark:text-[#DDD1F7] inline-flex items-center shrink-0">
                      {country.flag} {country.dialCode}
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={`${country.phoneMin}-digit local number`}
                      className="flex-1 h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    State / Province
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State or Province"
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    {country.postalLabel}
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder={country.postalPlaceholder}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                    Complete Delivery Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat, Street, Area, Landmark"
                    className="w-full h-10 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <LocationButton value={location} onChange={handleLocationChange} compact />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
            </div>

            {mode === 'reset' && (
              <div>
                <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                  Reset Code
                </label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="8-character code"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm font-mono uppercase text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                  {mode === 'reset' ? 'New Password' : 'Password'} *
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={mode === 'login' ? 1 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter password' : 'Minimum 6 characters'}
                    className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7C7196] hover:text-[#281B54] dark:hover:text-white cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError('');
                    setNotice('');
                  }}
                  className="text-xs font-medium text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-50 text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'forgot'
                ? 'Generate Reset Code'
                : 'Update Password'}
            </button>

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs text-[#6B6184] dark:text-[#B3A8CE] hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </form>

          <p className="mt-4 pt-3.5 border-t border-[#F0ECF7] dark:border-[#281F44] text-center text-[11px] text-[#7D7396] dark:text-[#9F94B9]">
            Online Ordering &amp; Shopping Management System · Developed by{' '}
            <strong className="text-[#281B54] dark:text-white">Javeria Noor</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
