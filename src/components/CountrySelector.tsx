import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe, Search, Check, AlertCircle } from 'lucide-react';
import { COUNTRIES, type CountryOption } from '../data/countries';

interface CountrySelectorProps {
  value: string;
  onChange: (country: CountryOption) => void;
  countries?: CountryOption[];
  compact?: boolean;
  label?: string;
  className?: string;
}

export function CountrySelector({
  value,
  onChange,
  countries = COUNTRIES,
  compact = false,
  label,
  className = '',
}: CountrySelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => countries.find((c) => c.code === value) || countries[0] || COUNTRIES[0],
    [countries, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.currency.toLowerCase().includes(q)
    );
  }, [countries, query]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-[#5E5278] dark:text-[#C5B8DF] mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center justify-between gap-2 w-full rounded-xl border transition-all cursor-pointer ${
          compact
            ? 'h-9 px-2.5 text-xs bg-[#F5F2FB] dark:bg-[#1E1733] border-[#E3DCF2] dark:border-[#342954] text-[#281F3D] dark:text-white hover:border-[#6A45AD]'
            : 'h-11 px-3.5 text-sm bg-[#FAF8FE] dark:bg-[#150F26] border-[#E0D8EE] dark:border-[#342954] text-[#211A33] dark:text-white hover:border-[#6A45AD] focus:outline-none focus:ring-2 focus:ring-[#6A45AD]/25'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={compact ? 'text-sm leading-none' : 'text-lg leading-none'}>
            {selected.flag}
          </span>
          {compact ? (
            <span className="font-semibold tracking-tight truncate">
              {selected.code === 'OTHER' ? 'Intl' : selected.code} · {selected.currency}
            </span>
          ) : (
            <span className="truncate font-medium">
              {selected.name}{' '}
              <span className="text-[#7B6D99] dark:text-[#A293C2] font-normal">
                ({selected.dialCode})
              </span>
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[#7B6D99] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute z-50 mt-1.5 rounded-2xl bg-white dark:bg-[#1A132B] border border-[#E3DCF2] dark:border-[#342954] shadow-2xl overflow-hidden ${
            compact ? 'right-0 w-72' : 'left-0 right-0 min-w-[260px]'
          }`}
        >
          <div className="p-2.5 border-b border-[#EFEAF8] dark:border-[#2C2247]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8C7DA8]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country, dial code, currency..."
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#F5F2FB] dark:bg-[#120C21] text-xs text-[#211A33] dark:text-white placeholder:text-[#9689B3] focus:outline-none focus:ring-1 focus:ring-[#6A45AD]"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#8C7DA8] flex flex-col items-center gap-1.5">
                <Globe className="w-4 h-4 opacity-60" />
                No matching country found.
              </div>
            ) : (
              filtered.map((country) => {
                const isActive = country.code === selected.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => {
                      onChange(country);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EFE9FB] dark:bg-[#2F2152] text-[#452483] dark:text-[#DDD0F7]'
                        : 'hover:bg-[#F7F4FC] dark:hover:bg-[#241B3B] text-[#281F3D] dark:text-[#E7E0F6]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0">{country.flag}</span>
                      <div className="min-w-0">
                        <div className="font-semibold truncate flex items-center gap-1.5">
                          <span>{country.name}</span>
                          {!country.supported && (
                            <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-[#7D6E9B] dark:text-[#A495C4]">
                          {country.dialCode} · {country.currency}{' '}
                          {country.supported ? `· ${country.deliveryDays}` : '· Unavailable'}
                        </div>
                      </div>
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5 text-[#5D33A8] dark:text-[#B99CF0] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
