import { useCallback, useMemo, useState } from 'react';
import { GlobeCanvas } from './components/GlobeCanvas';
import { ResultsSidebar } from './components/ResultsSidebar';
import { SummaryModal } from './components/SummaryModal';
import {
  MAX_SPINS,
  type BiomeCounts,
  type SpinRecord,
  type SpinSample,
} from './types/globe';
import { soundEffects } from './utils/sound';

export default function App() {
  const [records, setRecords] = useState<SpinRecord[]>([]);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const counts: BiomeCounts = useMemo(() => {
    const acc: BiomeCounts = {
      blue: 0,
      green: 0,
      white: 0,
      yellow: 0,
    };
    for (const r of records) {
      acc[r.color] += 1;
    }
    return acc;
  }, [records]);

  const handleSpinComplete = useCallback((sample: SpinSample) => {
    setRecords((prev) => {
      if (prev.length >= MAX_SPINS) return prev;
      const nextTurn = prev.length + 1;
      const nextRecord: SpinRecord = {
        ...sample,
        turn: nextTurn,
        timestamp: Date.now(),
      };
      const updated = [...prev, nextRecord];
      if (updated.length === MAX_SPINS) {
        setTimeout(() => {
          soundEffects.playSummaryFanfare();
          setIsSummaryOpen(true);
        }, 420);
      }
      return updated;
    });
  }, []);

  const handleReset = useCallback(() => {
    setRecords([]);
    setIsSummaryOpen(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEffects.muted = next;
      return next;
    });
  }, []);

  const isComplete = records.length >= MAX_SPINS;

  return (
    <main className="w-screen h-dvh flex flex-col sm:flex-row bg-[#060B14] text-slate-100 overflow-hidden">
      {/* Left / Main Stage: Interactive 3D Earth */}
      <section className="flex-1 min-w-0 min-h-0 relative">
        <GlobeCanvas
          spinCount={records.length}
          isComplete={isComplete}
          onSpinComplete={handleSpinComplete}
        />
      </section>

      {/* Right Side: Simplified Kid-Friendly Results Panel */}
      <ResultsSidebar
        records={records}
        counts={counts}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onReset={handleReset}
        onOpenSummary={() => setIsSummaryOpen(true)}
      />

      {/* 20-Turn Summary Modal */}
      <SummaryModal
        isOpen={isSummaryOpen}
        counts={counts}
        onRestart={handleReset}
      />
    </main>
  );
}
