'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { UsageMeter } from '@reg/spectrumui/usage-meter/usage-meter';
import { type UsageState } from '@reg/spectrumui/usage-meter/types';

const PORTSIDE_USAGE: UsageState = {
  promptTokens: 3_412,
  completionTokens: 688,
  contextWindow: 128_000,
  estimatedCostUsd: 0.0247,
};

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

function UsageMeterDemo({ variant }: { variant: 'Bar' | 'Inline' }) {
  const reduced = usePrefersReducedMotion();
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (reduced) {
      setFilled(true);
      return;
    }
    const t = setTimeout(() => setFilled((f) => !f), filled ? 4200 : 1200);
    return () => clearTimeout(t);
  }, [reduced, filled]);

  const usage = filled
    ? PORTSIDE_USAGE
    : { ...PORTSIDE_USAGE, promptTokens: 320, completionTokens: 0, estimatedCostUsd: 0.0021 };

  return <UsageMeter usage={usage} variant={variant} />;
}

const render = (variant: string) => <UsageMeterDemo variant={variant as 'Bar' | 'Inline'} />;

export default function Demo() {
  return <div className="w-full">{render('Bar')}</div>;
}
