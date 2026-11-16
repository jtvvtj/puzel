'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { ReasoningTrace } from '@reg/spectrumui/reasoning-trace/reasoning-trace';
import { type ReasoningStep } from '@reg/spectrumui/reasoning-trace/types';

const PORTSIDE_REASONING_STEPS: ReasoningStep[] = [
  { id: 'r1', content: 'The question is about a specific lane and a specific week, so I should pull lane performance for week 28 before anything else.' },
  { id: 'r2', content: 'On-time delivery is 71.4%, down 18.2 points. That is a large enough drop to have a single cause rather than drift, so I should look for an incident.' },
  { id: 'r3', content: 'There is a terminal congestion incident at Rotterdam across 14–17 July. Berth availability fell to one of four after a crane fault, and no weather holds were recorded — so congestion, not weather.' },
  { id: 'r4', content: 'Average transit ran 6.3 days against a contracted 4.0. That is past the 48-hour grace window, so this is a contractual breach and worth flagging, not just an operational note.' },
];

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

function ReasoningTraceDemo({ variant }: { variant: 'Steps' | 'Reasoning' }) {
  const reduced = usePrefersReducedMotion();
  const [visibleSteps, setVisibleSteps] = useState(1);
  const [status, setStatus] = useState<'thinking' | 'complete'>('thinking');

  useEffect(() => {
    if (reduced) return;
    if (status === 'thinking') {
      if (visibleSteps >= PORTSIDE_REASONING_STEPS.length) {
        const t = setTimeout(() => setStatus('complete'), 700);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setVisibleSteps((n) => n + 1), 1100);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setVisibleSteps(1);
      setStatus('thinking');
    }, 3600);
    return () => clearTimeout(t);
  }, [reduced, status, visibleSteps]);

  if (reduced) {
    return (
      <ReasoningTrace
        steps={PORTSIDE_REASONING_STEPS}
        status="complete"
        durationMs={4180}
        variant={variant}
        defaultOpen
      />
    );
  }

  return (
    <ReasoningTrace
      steps={PORTSIDE_REASONING_STEPS.slice(0, visibleSteps)}
      status={status}
      durationMs={PORTSIDE_REASONING_STEPS.length * 1100}
      variant={variant}
      defaultOpen
    />
  );
}

const render = (variant: string) => <ReasoningTraceDemo variant={variant as 'Steps' | 'Reasoning'} />;

export default function Demo() {
  return <div className="w-full">{render('Steps')}</div>;
}
