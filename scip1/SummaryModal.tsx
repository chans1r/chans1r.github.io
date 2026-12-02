import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  RotateCcw,
  Waves,
} from 'lucide-react';
import {
  BIOME_META,
  MAX_SPINS,
  type BiomeColor,
  type BiomeCounts,
} from '../types/globe';
import { soundEffects } from '../utils/sound';

interface SummaryModalProps {
  isOpen: boolean;
  counts: BiomeCounts;
  onRestart: () => void;
}

type EarthFeatureChoice = 'ocean' | 'land';

const COLOR_ORDER: BiomeColor[] = ['blue', 'green', 'white', 'yellow'];

const Q2_OPTIONS: {
  id: EarthFeatureChoice;
  label: string;
  icon?: typeof Waves;
  iconClass?: string;
}[] = [
  {
    id: 'ocean',
    label: '海洋',
    icon: Waves,
    iconClass: 'text-sky-400',
  },
  {
    id: 'land',
    label: '陸地',
  },
];

function getExpectedFeature(color: BiomeColor): EarthFeatureChoice {
  return color === 'blue' ? 'ocean' : 'land';
}

export function SummaryModal({
  isOpen,
  counts,
  onRestart,
}: SummaryModalProps) {
  const [selectedTopColor, setSelectedTopColor] = useState<BiomeColor | null>(
    null
  );
  const [q1WrongColor, setQ1WrongColor] = useState<BiomeColor | null>(null);
  const [q2Correct, setQ2Correct] = useState(false);
  const [q2WrongChoice, setQ2WrongChoice] = useState<EarthFeatureChoice | null>(
    null
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedTopColor(null);
      setQ1WrongColor(null);
      setQ2Correct(false);
      setQ2WrongChoice(null);
    }
  }, [isOpen, counts]);

  if (!isOpen) return null;

  const maxCount = Math.max(
    counts.blue,
    counts.green,
    counts.white,
    counts.yellow
  );

  const canRestart = Boolean(selectedTopColor && q2Correct);

  const handleSelectQ1 = (color: BiomeColor) => {
    if (selectedTopColor) return;
    if (counts[color] === maxCount) {
      setSelectedTopColor(color);
      setQ1WrongColor(null);
      soundEffects.playLockColor(color);
    } else {
      setQ1WrongColor(color);
    }
  };

  const handleSelectQ2 = (choice: EarthFeatureChoice) => {
    if (!selectedTopColor || q2Correct) return;
    if (choice === getExpectedFeature(selectedTopColor)) {
      setQ2Correct(true);
      setQ2WrongChoice(null);
      soundEffects.playSummaryFanfare();
    } else {
      setQ2WrongChoice(choice);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] bg-[#0F172A] border border-slate-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <h2
            id="summary-modal-title"
            className="text-2xl md:text-3xl font-bold text-white tracking-tight"
          >
            轉完 20 次啦！答答看小問題
          </h2>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto results-scroll p-5 md:p-6 space-y-5">
          {/* Big Combined Visual Proportion Bar */}
          <div className="h-9 w-full rounded-2xl bg-slate-800 overflow-hidden flex border border-slate-700">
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
                  className="h-full flex items-center justify-center text-base font-bold text-slate-950 font-mono-tabular overflow-hidden"
                >
                  {count >= 2 ? `${count}` : ''}
                </div>
              );
            })}
          </div>

          {/* 4 Big Color Cards */}
          <div className="grid grid-cols-2 gap-3">
            {COLOR_ORDER.map((color) => {
              const meta = BIOME_META[color];
              const count = counts[color];

              return (
                <div
                  key={color}
                  className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-7 h-7 rounded-lg border-2 border-white/30 shrink-0"
                      style={{ backgroundColor: meta.swatchHex }}
                    />
                    <span className="text-xl md:text-2xl font-bold text-white">
                      {meta.name}
                    </span>
                  </div>

                  <span className="font-mono-tabular text-2xl md:text-3xl font-bold text-white">
                    {count} 次
                  </span>
                </div>
              );
            })}
          </div>

          {/* Question 1 */}
          <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-4 md:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl md:text-2xl font-bold text-white">
                1. 哪種顏色最多？
              </h3>
              {selectedTopColor && (
                <span className="flex items-center gap-1.5 text-emerald-400 text-lg font-bold">
                  <CheckCircle2 className="w-6 h-6" />
                  <span>答對了！</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {COLOR_ORDER.map((color) => {
                const meta = BIOME_META[color];
                const isSelected = selectedTopColor === color;
                const isWrong = q1WrongColor === color;

                return (
                  <button
                    key={color}
                    type="button"
                    disabled={Boolean(selectedTopColor)}
                    onClick={() => handleSelectQ1(color)}
                    className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 flex items-center justify-center gap-3 text-xl md:text-2xl font-bold transition-colors ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/60 text-white'
                        : isWrong
                          ? 'border-amber-400 bg-amber-950/40 text-amber-200 cursor-pointer'
                          : selectedTopColor
                            ? 'border-slate-800 bg-slate-900/40 text-slate-500 cursor-default'
                            : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white active:scale-[0.98] cursor-pointer'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg border-2 border-white/40 shrink-0"
                      style={{ backgroundColor: meta.swatchHex }}
                    />
                    <span>{meta.name}</span>
                  </button>
                );
              })}
            </div>

            {q1WrongColor && !selectedTopColor && (
              <p className="text-lg font-bold text-amber-300">
                再數數看上面的數字，哪種顏色最多呢？
              </p>
            )}
          </div>

          {/* Question 2 */}
          {selectedTopColor && (
            <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2.5 flex-wrap">
                  <span>2. 該顏色</span>
                  <span className="inline-flex items-center gap-1.5 text-sky-300">
                    <span
                      className="w-5 h-5 rounded-md border border-white/40 inline-block"
                      style={{
                        backgroundColor: BIOME_META[selectedTopColor].swatchHex,
                      }}
                    />
                    <span>({BIOME_META[selectedTopColor].name})</span>
                  </span>
                  <span>代表地球上的甚麼？</span>
                </h3>
                {q2Correct && (
                  <span className="flex items-center gap-1.5 text-emerald-400 text-lg font-bold">
                    <CheckCircle2 className="w-6 h-6" />
                    <span>答對啦！</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {Q2_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const expected = getExpectedFeature(selectedTopColor);
                  const isCorrectChoice = q2Correct && option.id === expected;
                  const isWrong = q2WrongChoice === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={q2Correct}
                      onClick={() => handleSelectQ2(option.id)}
                      className={`min-h-[66px] px-4 py-3 rounded-2xl border-2 flex items-center justify-center gap-3 text-2xl font-bold transition-colors ${
                        isCorrectChoice
                          ? 'border-emerald-400 bg-emerald-950/60 text-white'
                          : isWrong
                            ? 'border-amber-400 bg-amber-950/40 text-amber-200 cursor-pointer'
                            : q2Correct
                              ? 'border-slate-800 bg-slate-900/40 text-slate-500 cursor-default'
                              : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white active:scale-[0.98] cursor-pointer'
                      }`}
                    >
                      {Icon && (
                        <Icon
                          className={`w-7 h-7 shrink-0 ${option.iconClass ?? ''}`}
                        />
                      )}
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>

              {q2WrongChoice && !q2Correct && (
                <p className="text-lg font-bold text-amber-300">
                  再想一想，{BIOME_META[selectedTopColor].name}在地球上是海洋還是陸地呢？
                </p>
              )}

              {q2Correct && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3.5 text-lg md:text-xl font-bold text-emerald-200">
                  {selectedTopColor === 'blue'
                    ? '太棒了！藍色代表海洋，地球大部分都是海洋喔！'
                    : `太棒了！${BIOME_META[selectedTopColor].name}代表陸地，不過地球上大部分都是藍色的海洋喔！`}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Big Kid-Friendly Footer Button */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#0B111E] flex items-center justify-between gap-4 shrink-0">
          <p className="text-base md:text-lg font-bold text-slate-400">
            {canRestart
              ? '完成囉！可以再玩一次！'
              : '先答完兩題，就可以按「再玩一次」'}
          </p>
          <button
            type="button"
            disabled={!canRestart}
            onClick={onRestart}
            className={`min-h-[58px] px-7 py-3 rounded-2xl text-xl md:text-2xl font-bold flex items-center gap-2.5 transition-colors shrink-0 ${
              canRestart
                ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            {canRestart ? (
              <RotateCcw className="w-6 h-6" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
            <span>再玩一次</span>
          </button>
        </div>
      </div>
    </div>
  );
}
