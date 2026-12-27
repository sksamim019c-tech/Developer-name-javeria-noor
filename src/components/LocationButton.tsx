import { useState } from 'react';
import { MapPin, Loader2, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import type { UserLocation } from '../types';

export interface ReverseGeocodedAddress {
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
}

interface LocationButtonProps {
  value: UserLocation | null;
  onChange: (location: UserLocation | null, suggested?: ReverseGeocodedAddress) => void;
  compact?: boolean;
}

export function LocationButton({ value, onChange, compact = false }: LocationButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('Your browser does not support location detection. Please enter your address manually.');
      return;
    }

    setStatus('loading');
    setMessage('Requesting one-time location access to suggest your delivery address...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const captured: UserLocation = {
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
          accuracy: Math.round(accuracy),
          capturedAt: new Date().toISOString(),
          consentGiven: true,
        };

        let suggested: ReverseGeocodedAddress | undefined;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
              String(captured.latitude)
            )}&lon=${encodeURIComponent(String(captured.longitude))}&zoom=16&addressdetails=1`,
            { headers: { Accept: 'application/json' } }
          );
          if (resp.ok) {
            const json = (await resp.json()) as {
              display_name?: string;
              address?: {
                road?: string;
                suburb?: string;
                neighbourhood?: string;
                city?: string;
                town?: string;
                village?: string;
                state?: string;
                province?: string;
                postcode?: string;
                country_code?: string;
              };
            };
            const a = json.address;
            if (a) {
              const streetParts = [a.road, a.neighbourhood, a.suburb].filter(Boolean);
              suggested = {
                address: streetParts.join(', ') || json.display_name?.split(',').slice(0, 3).join(','),
                city: a.city || a.town || a.village || '',
                state: a.state || a.province || '',
                postalCode: a.postcode || '',
                countryCode: a.country_code ? a.country_code.toUpperCase() : undefined,
              };
              captured.label = [suggested.city, suggested.state, suggested.countryCode]
                .filter(Boolean)
                .join(', ');
            }
          }
        } catch {
          // Reverse geocoding is optional; coordinates still saved with user consent
        }

        onChange(captured, suggested);
        setStatus('success');
        setMessage(
          suggested?.city
            ? `Address suggestion filled (${suggested.city}). You can edit any field below.`
            : 'Current location saved once with your permission. Please verify your address below.'
        );
      },
      (err) => {
        setStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setMessage('Location permission declined. No problem — just type your delivery address manually.');
        } else {
          setMessage('Could not determine your location right now. Please enter your address manually.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const handleClear = () => {
    onChange(null);
    setStatus('idle');
    setMessage('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleRequestLocation}
          disabled={status === 'loading'}
          className={`inline-flex items-center gap-2 rounded-xl font-semibold transition-all cursor-pointer border ${
            compact
              ? 'h-9 px-3 text-xs'
              : 'h-10 px-4 text-xs sm:text-sm'
          } ${
            value?.consentGiven
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300'
              : 'bg-[#F4EEFD] dark:bg-[#271C45] border-[#D9CCF2] dark:border-[#433273] text-[#4E2A96] dark:text-[#D9CAFA] hover:bg-[#EAE0FA] dark:hover:bg-[#322459]'
          }`}
        >
          {status === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : value?.consentGiven ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <MapPin className="w-4 h-4" />
          )}
          <span>
            {status === 'loading'
              ? 'Detecting location...'
              : value?.consentGiven
              ? 'Location Attached (Optional)'
              : 'Use My Current Location'}
          </span>
        </button>

        {value?.consentGiven && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg text-xs text-[#7D6E9B] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Remove
          </button>
        )}
      </div>

      {value?.consentGiven && (
        <p className="text-[11px] text-[#6B5D8A] dark:text-[#A99AC7] leading-relaxed">
          Shared once with your consent for order fulfillment ({value.latitude.toFixed(4)},{' '}
          {value.longitude.toFixed(4)}
          {value.label ? ` · ${value.label}` : ''}). Never tracked in the background.
        </p>
      )}

      {message && status !== 'idle' && (
        <div
          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] leading-relaxed ${
            status === 'error'
              ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50'
              : status === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50'
              : 'bg-[#F5F2FB] dark:bg-[#1E1733] text-[#5D4F7B] dark:text-[#C5B8E0]'
          }`}
        >
          {status === 'error' && <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
