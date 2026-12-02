import { useEffect, useRef } from 'react';
import { BarChart3, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  BIOME_META,
  MAX_SPINS,
  type BiomeColor,
  type BiomeCounts,
  type SpinRecord,
} from '../types/globe';

interface ResultsSidebarProps {
  records: SpinRecord[];
  counts: BiomeCounts;
  isMuted: boolean;
  onToggleMute: () => void;
  onReset: () => void;
  onOpenSummary: () => void;
}

const COLOR_ORDER: BiomeColor[] = ['blue', 'green', 'white', 'yellow'];
const SLOTS = Array.from({ length: MAX_SPINS }, (_, idx) => idx + 1);

export function ResultsSidebar({
  records,
  counts,
  isMuted,
  onToggleMute,
  onReset,
  onOpenSummary,
}: ResultsSidebarProps) {
  const latestRef = useRef<HTMLDivElement | null>(null);
  const isComplete = records.length >= MAX_SPINS;

  useEffect(() => {
    latestRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [records.length]);

  return (
    <aside className="w-full sm:w-[310px] md:w-[360px] lg:w-[410px] xl:w-[440px] h-[45dvh] sm:h-full shrink-0 bg-[#0B111E] border-t sm:border-t-0 sm:border-l border-slate-800 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            紀錄
          </h1>
          <span className="font-mono-tabular text-lg md:text-xl font-bold text-sky-300">
            {records.length}/{MAX_SPINS}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? '開啟聲音' : '關掉聲音'}
            className="w-12 h-12 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="h-12 px-4 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white text-base md:text-lg font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重玩</span>
          </button>
        </div>
      </div>

      {/* 4 Large Color Tally Boxes */}
      <div className="p-3.5 border-b border-slate-800 shrink-0">
        <div className="grid grid-cols-2 gap-2.5">
          {COLOR_ORDER.map((color) => {
            const meta = BIOME_META[color];
            const count = counts[color];
            return (
              <div
                key={color}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 px-3.5 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-md border-2 border-white/30 shrink-0"
                    style={{ backgroundColor: meta.swatchHex }}
                  />
                  <span className="text-xl md:text-2xl font-bold text-white">
                    {meta.name}
                  </span>
                </div>
                <span className="font-mono-tabular text-2xl md:text-3xl font-bold text-white">
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        {/* Visual Color Ratio Bar */}
        <div className="mt-3 h-3.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
          {COLOR_ORDER.map((color) => {
            const count = counts[color];
            if (count === 0) return null;
            return (
              <div
                key={color}
                style={{
                  width: `${(count / MAX_SPINS) * 100}%`,
                  backgroundColor: BIOME_META[color].barHex,
                }}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>
      </div>

      {/* 20 Numbered Color Slots (No coordinates, no region names) */}
      <div className="flex-1 overflow-y-auto results-scroll p-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          {SLOTS.map((turnNum) => {
            const rec = records[turnNum - 1];
            const isLatest = turnNum === records.length;

            if (!rec) {
              return (
                <div
                  key={turnNum}
                  className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 px-3 py-2.5 flex items-center gap-2.5"
                >
                  <span className="font-mono-tabular text-base font-bold text-slate-600 w-7">
                    {turnNum}.
                  </span>
                  <span className="text-base font-medium text-slate-600">⋯</span>
                </div>
              );
            }

            const meta = BIOME_META[rec.color];
            return (
              <div
                key={turnNum}
                ref={isLatest ? latestRef : undefined}
                className="rounded-xl border border-slate-700/80 bg-slate-900/85 px-3 py-2.5 flex items-center gap-2.5"
              >
                <span className="font-mono-tabular text-base font-bold text-slate-400 w-7 shrink-0">
                  {turnNum}.
                </span>
                <span
                  className="w-5 h-5 rounded-md border border-white/30 shrink-0"
                  style={{ backgroundColor: meta.swatchHex }}
                />
                <span className={`text-lg md:text-xl font-bold ${meta.textClass}`}>
                  {meta.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Button when 20 spins complete */}
      {isComplete && (
        <div className="p-3.5 border-t border-slate-800 bg-[#0D1526] shrink-0">
          <button
            type="button"
            onClick={onOpenSummary}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <BarChart3 className="w-6 h-6" />
            <span>看總結表</span>
          </button>
        </div>
      )}
    </aside>
  );
}
