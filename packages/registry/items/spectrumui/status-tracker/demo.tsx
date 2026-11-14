'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { StatusTracker } from '@reg/spectrumui/status-tracker/status-tracker';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

const TRACKER_STAGES = [
  { id: 'g1', label: 'Queued' },
  { id: 'g2', label: 'Embedding' },
  { id: 'g3', label: 'Indexing' },
  { id: 'g4', label: 'Ready' },
];

function StatusTrackerDemo({ variant }: { variant: 'Default' | 'Minimal' }) {
  const reduced = usePrefersReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setTick((n) => (n >= 13 ? 0 : n + 1)), 700);
    return () => clearTimeout(t);
  }, [reduced, tick]);

  const activeIndex = reduced ? 2 : Math.min(4, Math.floor(tick / 3));
  const progress = reduced ? 0.6 : (tick % 3) / 3;

  return (
    <StatusTracker
      stages={TRACKER_STAGES}
      activeIndex={activeIndex}
      progress={progress}
      detail={activeIndex >= 4 ? 'Knowledge base ready' : 'Indexing 1,204 documents'}
      variant={variant}
    />
  );
}

const render = (variant: string) => <StatusTrackerDemo variant={variant as 'Default' | 'Minimal'} />;

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
