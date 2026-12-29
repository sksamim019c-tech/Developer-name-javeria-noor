import { useEffect, useState } from 'react';
import { Clock, Truck, Tag, Globe, ShieldCheck } from 'lucide-react';
import {
  formatCountryLocalTime,
  formatLocalPrice,
  getEstimatedDeliveryRange,
  type CountryOption,
} from '../data/countries';

interface CountryBarProps {
  country: CountryOption;
  countries: CountryOption[];
  onCountryChange: (c: CountryOption) => void;
}

export function CountryBar({ country, countries, onCountryChange }: CountryBarProps) {
  const [localTime, setLocalTime] = useState(() => formatCountryLocalTime(country.timezone));

  useEffect(() => {
    setLocalTime(formatCountryLocalTime(country.timezone));
    const timer = setInterval(() => {
      setLocalTime(formatCountryLocalTime(country.timezone));
    }, 30_000);
    return () => clearInterval(timer);
  }, [country.timezone]);

  const deliveryRange = country.supported
    ? getEstimatedDeliveryRange(country.deliveryDays, country.timezone)
    : 'Delivery unavailable';

  const quickSwitchCodes = ['IN', 'PK', 'AE', 'GB', 'US'];
  const quickCountries = countries.filter((c) => quickSwitchCodes.includes(c.code));

  return (
    <div className="bg-[#281B54] dark:bg-[#0D081D] text-[#EDE7FA] border-b border-white/10">
      <div className="px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 sm:gap-4 text-[11px]">
        {/* Left: Live Local Time + Delivery Estimate + Free Shipping */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <span className="inline-flex items-center gap-1 font-semibold text-white whitespace-nowrap shrink-0">
            <span>{country.flag}</span>
            <span className="hidden sm:inline">{country.name}</span>
            <span className="text-[#C8B7F0] font-normal">{country.currency}</span>
          </span>

          {localTime && (
            <span className="hidden md:inline-flex items-center gap-1 text-[#DDD2F7] whitespace-nowrap tabular-nums">
              <Clock className="w-3 h-3 text-[#B9A4ED] shrink-0" />
              <span>Local: {localTime}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1 text-[#DDD2F7] min-w-0 truncate">
            <Truck className="w-3 h-3 text-[#B9A4ED] shrink-0" />
            <span className="truncate">
              {country.supported
                ? `Est. ${deliveryRange} · Free ${formatLocalPrice(country.freeShippingAboveINR, country)}+`
                : 'Currently unavailable'}
            </span>
          </span>

          {country.offerHeadline && (
            <span className="hidden xl:inline-flex items-center gap-1 text-[#FCE08E] truncate max-w-[360px]">
              <Tag className="w-3 h-3 shrink-0" />
              <span className="truncate">{country.offerHeadline}</span>
            </span>
          )}
        </div>

        {/* Right: Mobile Select / Desktop Quick Country Switcher */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Globe className="w-3 h-3 text-[#B9A4ED] hidden sm:block" />

          <select
            aria-label="Select country and currency"
            value={country.code}
            onChange={(e) => {
              const found = countries.find((c) => c.code === e.target.value);
              if (found) onCountryChange(found);
            }}
            className="sm:hidden bg-[#3A2875] text-white text-[11px] font-semibold rounded px-1.5 py-0.5 border border-white/15 focus:outline-none"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code} className="bg-[#281B54] text-white">
                {c.flag} {c.currency}
              </option>
            ))}
          </select>

          <div className="hidden sm:flex items-center gap-1">
            {quickCountries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => onCountryChange(c)}
                className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  c.code === country.code
                    ? 'bg-white text-[#281B54]'
                    : 'text-[#D6C9F5] hover:bg-white/10'
                }`}
              >
                {c.flag} {c.currency}
              </button>
            ))}
          </div>

          <span
            className="hidden lg:inline-flex items-center gap-1 text-[10px] text-[#BFB0E8] pl-1.5 border-l border-white/15 whitespace-nowrap"
            title="Exact GPS location is only requested if you grant permission during checkout or profile setup."
          >
            <ShieldCheck className="w-3 h-3 text-emerald-300" />
            Permission-based
          </span>
        </div>
      </div>
    </div>
  );
}
