import { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Images,
  Pause,
  Play,
  MoveHorizontal,
} from 'lucide-react';

interface Phone360ViewerProps {
  name: string;
  primaryImage: string | null;
  gallery?: string[];
  frames360?: string[];
  badge?: string | null;
  enableAnimations?: boolean;
}

function getAngleLabel(url: string, idx: number, total: number): string {
  const lower = url.toLowerCase();
  if (lower.includes('front')) return 'Front';
  if (lower.includes('side')) return 'Side';
  if (lower.includes('quarter')) return '45° Camera';
  if (lower.includes('back') || lower.includes('pixel') || lower.includes('emerald') || lower.includes('ultramarine') || lower.includes('rose')) {
    return 'Back';
  }
  if (idx === 0) return 'Main View';
  if (idx === total - 1) return 'Side View';
  return `View ${idx + 1}`;
}

export function Phone360Viewer({
  name,
  primaryImage,
  gallery = [],
  frames360 = [],
  badge,
  enableAnimations = true,
}: Phone360ViewerProps) {
  const has360 = frames360.length >= 3;
  const displayFrames = has360
    ? frames360
    : Array.from(new Set([primaryImage, ...gallery].filter((u): u is string => Boolean(u))));

  const [mode, setMode] = useState<'360' | 'gallery'>(has360 ? '360' : 'gallery');
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [autoSpin, setAutoSpin] = useState(false);

  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const accDragRef = useRef(0);

  const activeList = mode === '360' && has360 ? frames360 : displayFrames;
  const currentUrl = activeList[index % Math.max(1, activeList.length)] || primaryImage || '';

  useEffect(() => {
    setIndex(0);
    setZoom(1);
    setMode(has360 ? '360' : 'gallery');
    setAutoSpin(false);
  }, [name, has360]);

  useEffect(() => {
    if (!autoSpin || !enableAnimations || activeList.length < 2 || zoom > 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % activeList.length);
    }, 650);
    return () => clearInterval(id);
  }, [autoSpin, enableAnimations, activeList.length, zoom]);

  const stepFrame = (delta: number) => {
    if (activeList.length < 2) return;
    setIndex((prev) => (prev + delta + activeList.length) % activeList.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom > 1) return;
    draggingRef.current = true;
    startXRef.current = e.clientX;
    accDragRef.current = 0;
    setAutoSpin(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom > 1) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      setPanOrigin({ x, y });
      return;
    }
    if (!draggingRef.current || activeList.length < 2) return;
    const dx = e.clientX - startXRef.current;
    accDragRef.current += dx;
    startXRef.current = e.clientX;
    const threshold = 38;
    if (Math.abs(accDragRef.current) >= threshold) {
      const steps = Math.trunc(accDragRef.current / threshold);
      accDragRef.current -= steps * threshold;
      stepFrame(steps > 0 ? 1 : -1);
    }
  };

  const stopDrag = () => {
    draggingRef.current = false;
  };

  const toggleZoom = () => {
    setAutoSpin(false);
    setZoom((z) => (z === 1 ? 1.75 : z < 2.2 ? 2.25 : 1));
    setPanOrigin({ x: 50, y: 50 });
  };

  const angleProgress = activeList.length > 1 ? Math.round((index / activeList.length) * 360) : 0;

  return (
    <div className="space-y-3 select-none">
      {/* Mode switch when real 360 frames exist */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3EFFA] dark:bg-[#221A3B] border border-[#E5DDF4] dark:border-[#342958]">
          {has360 && (
            <button
              type="button"
              onClick={() => {
                setMode('360');
                setIndex(0);
                setZoom(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                mode === '360'
                  ? 'bg-[#4E2A96] text-white shadow-sm'
                  : 'text-[#5A4882] dark:text-[#C5B7E8] hover:bg-white/60 dark:hover:bg-white/5'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              360° Interactive View
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode('gallery');
              setAutoSpin(false);
              setIndex(0);
              setZoom(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              mode === 'gallery'
                ? 'bg-[#4E2A96] text-white shadow-sm'
                : 'text-[#5A4882] dark:text-[#C5B7E8] hover:bg-white/60 dark:hover:bg-white/5'
            }`}
          >
            <Images className="w-3.5 h-3.5" />
            Photo Gallery ({displayFrames.length})
          </button>
        </div>

        <span className="text-[11px] font-medium text-[#70618F] dark:text-[#B4A6D6]">
          {has360 && mode === '360' ? `${angleProgress}° angle` : getAngleLabel(currentUrl, index, activeList.length)}
        </span>
      </div>

      {/* Main interactive stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
        onDoubleClick={toggleZoom}
        style={{ touchAction: zoom > 1 ? 'auto' : 'pan-y' }}
        className={`relative rounded-2xl overflow-hidden bg-[#F5F3FA] dark:bg-[#1C1633] border border-[#E7E0F3] dark:border-[#2F2450] aspect-square flex items-center justify-center ${
          zoom > 1 ? 'cursor-zoom-out' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={`${name} - ${getAngleLabel(currentUrl, index, activeList.length)}`}
            draggable={false}
            decoding="async"
            className={`w-full h-full object-contain ${enableAnimations ? 'transition-transform duration-200 ease-out' : ''}`}
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
            }}
          />
        ) : (
          <div className="text-xs text-[#7D6E9C]">No image available</div>
        )}

        {badge && (
          <span className="absolute top-3 left-3 bg-[#281B54] text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-md shadow">
            {badge}
          </span>
        )}

        {/* Controls overlay top-right */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {has360 && mode === '360' && enableAnimations && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoom(1);
                setAutoSpin((s) => !s);
              }}
              aria-label={autoSpin ? 'Pause 360 rotation' : 'Play 360 rotation'}
              className="w-8 h-8 rounded-full bg-white/90 dark:bg-[#17112B]/90 border border-[#E2DAF0] dark:border-[#362B5A] text-[#281B54] dark:text-white flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
            >
              {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleZoom();
            }}
            aria-label={zoom > 1 ? 'Zoom out' : 'Zoom in'}
            className="w-8 h-8 rounded-full bg-white/90 dark:bg-[#17112B]/90 border border-[#E2DAF0] dark:border-[#362B5A] text-[#281B54] dark:text-white flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
          >
            {zoom > 1 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Left / Right buttons */}
        {activeList.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAutoSpin(false);
                stepFrame(-1);
              }}
              aria-label="Previous angle"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-[#17112B]/85 border border-[#E2DAF0] dark:border-[#362B5A] text-[#281B54] dark:text-white flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAutoSpin(false);
                stepFrame(1);
              }}
              aria-label="Next angle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-[#17112B]/85 border border-[#E2DAF0] dark:border-[#362B5A] text-[#281B54] dark:text-white flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Bottom hint pill */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#1E1438]/80 text-white text-[10px] font-medium px-3 py-1 rounded-full backdrop-blur-sm inline-flex items-center gap-1.5 whitespace-nowrap">
          <MoveHorizontal className="w-3 h-3" />
          {zoom > 1
            ? 'Move cursor to inspect · Double-tap to reset'
            : has360 && mode === '360'
            ? 'Swipe or drag left-right to rotate 360°'
            : 'Swipe or tap thumbnails · Double-tap to zoom'}
        </div>
      </div>

      {/* Angle selector thumbnails */}
      {displayFrames.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {displayFrames.map((url, idx) => {
            const label = getAngleLabel(url, idx, displayFrames.length);
            const active = url === currentUrl;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  setZoom(1);
                  const found = activeList.indexOf(url);
                  if (found >= 0) setIndex(found);
                  else {
                    setMode('gallery');
                    setIndex(idx);
                  }
                }}
                className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[#F5F3FA] dark:bg-[#1C1633] border-2 transition-all cursor-pointer ${
                  active
                    ? 'border-[#5B3A9E] ring-2 ring-[#5B3A9E]/25 scale-[1.03]'
                    : 'border-[#E6DFF3] dark:border-[#322755] opacity-80 hover:opacity-100'
                }`}
              >
                <img src={url} alt={label} loading="lazy" decoding="async" className="w-full h-full object-contain p-1" />
                <span className="absolute bottom-0 inset-x-0 bg-[#1F153B]/75 text-white text-[9px] font-semibold text-center py-0.5 truncate px-1">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!has360 && (
        <p className="text-[11px] text-[#7A6C99] dark:text-[#AEA0D0] flex items-center gap-1.5">
          <Images className="w-3.5 h-3.5 shrink-0" />
          360° turntable is not yet uploaded for this model — showing real verified photo gallery instead.
        </p>
      )}
    </div>
  );
}
