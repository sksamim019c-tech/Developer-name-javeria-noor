import { useEffect, useState } from 'react';
import {
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Mail,
  KeyRound,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { apiRequest, setAuthToken } from '../api';
import {
  getFirebaseAuthErrorMessage,
  signInWithGooglePopup,
  signOutFromFirebase,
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

type AuthMode = 'login' | 'email-otp' | 'register' | 'forgot' | 'reset';

interface AuthProvidersStatus {
  google: boolean;
  emailOtp: boolean;
  emailOtpProvider: 'brevo' | 'resend' | null;
  otpExpirySeconds: number;
  otpResendCooldownSeconds: number;
  otpMaxAttempts: number;
}

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register' | 'email-otp';
  promptContext?: string;
  defaultCountryCode?: string;
  onClose: () => void;
  onAuthenticated: (user: User, source?: 'google' | 'email_otp' | 'local') => void;
  onAuthWarning?: (message: string) => void;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function AuthModal({
  open,
  initialMode = 'login',
  promptContext,
  defaultCountryCode = 'IN',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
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

  // Email OTP state
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiryLeft, setOtpExpiryLeft] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [providers, setProviders] = useState<AuthProvidersStatus | null>(null);

  // Password reset code state (real email only — no demo code)
  const [resetCode, setResetCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError('');
    setNotice('');
    setOtpCode('');
    setOtpSent(false);
    setOtpExpiryLeft(0);
    setResendLeft(0);
    apiRequest<AuthProvidersStatus>('/api/auth/providers')
      .then((res) => setProviders(res))
      .catch(() => setProviders(null));
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || (otpExpiryLeft <= 0 && resendLeft <= 0)) return;
    const timer = window.setInterval(() => {
      setOtpExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, otpExpiryLeft, resendLeft]);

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
    setError('');
    setNotice('');
    setGoogleLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      const idToken = await fbUser.getIdToken(true);
      const res = await apiRequest<{ user: User; token?: string }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({
          idToken,
          country: country.name,
          country_code: country.code,
          dial_code: country.dialCode,
        }),
      });
      if (res.token) setAuthToken(res.token);
      onAuthenticated({ ...res.user, authProvider: 'google' }, 'google');
      onClose();
    } catch (err) {
      // Ensure half-completed Firebase client state is cleared if backend verification fails
      await signOutFromFirebase().catch(() => {});
      const message = getFirebaseAuthErrorMessage(err);
      setError(message);
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSendEmailOtp() {
    setError('');
    setNotice('');
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid Gmail or email address first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await apiRequest<{
        message: string;
        expiresInSeconds: number;
        resendAfterSeconds: number;
      }>('/api/auth/otp/email/send', {
        method: 'POST',
        body: JSON.stringify({ email: trimmed }),
      });
      setOtpSent(true);
      setOtpCode('');
      setOtpExpiryLeft(res.expiresInSeconds || 300);
      setResendLeft(res.resendAfterSeconds || 60);
      setNotice(res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send OTP email.';
      setError(msg);
      const waitMatch = msg.match(/wait (\d+)s/i);
      if (waitMatch) setResendLeft(Number(waitMatch[1]));
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    const trimmedEmail = email.trim().toLowerCase();
    const cleanedOtp = otpCode.replace(/\D/g, '').slice(0, 6);
    if (!trimmedEmail || cleanedOtp.length !== 6) {
      setError('Enter your email and the 6-digit OTP code received in your inbox.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User; token?: string }>('/api/auth/otp/email/verify', {
        method: 'POST',
        body: JSON.stringify({
          email: trimmedEmail,
          code: cleanedOtp,
          country: country.name,
          country_code: country.code,
          dial_code: country.dialCode,
        }),
      });
      if (res.token) setAuthToken(res.token);
      onAuthenticated({ ...res.user, authProvider: 'email_otp' }, 'email_otp');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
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
        const res = await apiRequest<{
          message: string;
          expiresInSeconds?: number;
          resendAfterSeconds?: number;
        }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setNotice(res.message);
        setOtpExpiryLeft(res.expiresInSeconds || 300);
        setResendLeft(res.resendAfterSeconds || 60);
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode.trim(), new_password: password }),
        });
        setNotice(res.message);
        setPassword('');
        setResetCode('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  const showPrimaryMethods = mode === 'login' || mode === 'email-otp' || mode === 'register';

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
            {promptContext
              ? promptContext
              : mode === 'email-otp'
              ? 'Passwordless sign-in with a real 6-digit Email OTP'
              : mode === 'login'
              ? 'Sign in to access orders, wishlist & saved bag'
              : mode === 'register'
              ? 'Worldwide registration · Order from 14+ supported countries'
              : mode === 'forgot'
              ? 'Receive a 6-digit password reset code via email'
              : 'Enter your emailed code and set a new password'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          {/* Primary Google Sign-In Button (always visible, verified server-side) */}
          {showPrimaryMethods && (
            <div className="mb-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading || otpSending}
                className="w-full h-11 rounded-lg bg-white dark:bg-[#231B40] border border-[#D4CAE8] dark:border-[#42356E] hover:bg-[#F7F4FC] dark:hover:bg-[#2C2250] disabled:opacity-60 text-[#1F1733] dark:text-white text-xs font-semibold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer"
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
                <span>{googleLoading ? 'Opening Google Account Selector...' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-3 mt-3.5">
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#867C9E] dark:text-[#9E92BA] font-medium">
                  or continue with email
                </span>
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          {showPrimaryMethods && (
            <div className="grid grid-cols-3 p-1 rounded-lg bg-[#F5F2FA] dark:bg-[#231B40] mb-4 gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode('email-otp');
                  setError('');
                  setNotice('');
                }}
                className={`py-2 px-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  mode === 'email-otp'
                    ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                    : 'text-[#6A6084] dark:text-[#B3A8CE]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" /> Email OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className={`py-2 px-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                    : 'text-[#6A6084] dark:text-[#B3A8CE]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" /> Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setNotice('');
                }}
                className={`py-2 px-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                    : 'text-[#6A6084] dark:text-[#B3A8CE]'
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {error && (
            <div className="mb-3.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            </div>
          )}

          {notice && (
            <div className="mb-3.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {/* EMAIL OTP MODE */}
          {mode === 'email-otp' ? (
            <form onSubmit={handleVerifyEmailOtp} className="space-y-3.5">
              {providers && !providers.emailOtp && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11.5px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Email OTP delivery is pending server email setup (<code className="font-mono">BREVO_API_KEY</code> &amp;{' '}
                    <code className="font-mono">MAIL_FROM</code>). Meanwhile, use <strong>Continue with Google</strong> or Password sign-in.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3] mb-1">
                  Gmail or Email Address *
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="flex-1 h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                  <button
                    type="button"
                    onClick={handleSendEmailOtp}
                    disabled={otpSending || resendLeft > 0 || loading}
                    className="h-10 px-3.5 rounded-lg bg-[#281B54] hover:bg-[#3A2778] disabled:opacity-50 text-white text-xs font-semibold shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    {otpSending ? (
                      'Sending...'
                    ) : resendLeft > 0 ? (
                      `Wait ${resendLeft}s`
                    ) : otpSent ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" /> Resend
                      </>
                    ) : (
                      'Send OTP'
                    )}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-[#4D4466] dark:text-[#CBC1E3]">
                      6-Digit Verification Code *
                    </label>
                    <span className="text-[11px] font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] tabular-nums">
                      {otpExpiryLeft > 0 ? `Expires in ${formatTimer(otpExpiryLeft)}` : 'Expired — click Resend'}
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full h-11 px-4 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-center text-lg font-mono tracking-[0.35em] text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
                  />
                  <p className="text-[11px] text-[#7A7094] dark:text-[#9E92BA] mt-1">
                    Valid for 5 minutes · Maximum 5 incorrect attempts allowed.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !otpSent || otpCode.length !== 6 || otpExpiryLeft === 0}
                className="w-full h-11 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-50 text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
              >
                {loading ? 'Verifying OTP...' : 'Verify OTP & Sign In'}
              </button>
            </form>
          ) : (
            /* EMAIL + PASSWORD / REGISTER / FORGOT / RESET FORM */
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
                    <CountrySelector label="Country *" value={country.code} onChange={setCountry} />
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
                    6-Digit Reset Code (from your email) *
                  </label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.trim())}
                    placeholder="Enter 6-digit code"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-sm font-mono tracking-widest text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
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
                  ? 'Send Reset Code'
                  : 'Update Password'}
              </button>

              {(mode === 'forgot' || mode === 'reset') && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setNotice('');
                  }}
                  className="w-full text-xs text-[#6B6184] dark:text-[#B3A8CE] hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              )}
            </form>
          )}

          <p className="mt-4 pt-3.5 border-t border-[#F0ECF7] dark:border-[#281F44] text-center text-[11px] text-[#7D7396] dark:text-[#9F94B9]">
            Online Ordering &amp; Shopping Management System · Developed by{' '}
            <strong className="text-[#281B54] dark:text-white">Javeria Noor</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
