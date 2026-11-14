'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { InlineEdit } from '@reg/spectrumui/inline-edit/inline-edit';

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

function InlineEditDemo() {
  const reduced = usePrefersReducedMotion();
  const [manual, setManual] = useState(false);
  const [phase, setPhase] = useState<'selected' | 'reviewing' | 'accepted'>('selected');

  useEffect(() => {
    if (manual || reduced) return;
    const delays = { selected: 2000, reviewing: 2600, accepted: 2800 } as const;
    const next = { selected: 'reviewing', reviewing: 'accepted', accepted: 'selected' } as const;
    const t = setTimeout(() => setPhase((p) => next[p]), delays[phase]);
    return () => clearTimeout(t);
  }, [manual, reduced, phase]);

  return (
    <InlineEdit
      before="Meridian Lines ran 2.3 days over the contracted transit window, "
      selection="which is a situation that we think may possibly warrant some kind of formal follow-up"
      suggestion="which warrants a formal SLA-breach notice"
      after=" before the next sailing."
      phase={manual ? undefined : reduced ? 'reviewing' : phase}
      onAccept={() => setManual(true)}
      onReject={() => setManual(true)}
    />
  );
}

const render = (_variant: string) => <InlineEditDemo />;

export default function Demo() {
  return <div className="w-full">{render('')}</div>;
}
