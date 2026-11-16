'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { StreamingText } from '@reg/spectrumui/streaming-text/streaming-text';
import { useEffect, useState } from 'react';
import { type Citation, type SuggestedPrompt } from '@reg/spectrumui/streaming-text/types';

const PORTSIDE_SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  { id: 'delays', label: 'Why did Rotterdam slip last week?', prompt: 'Why did our Rotterdam lane slip last week?' },
  { id: 'cost', label: 'Compare air vs ocean on APAC lanes' },
  { id: 'risk', label: 'Which shipments are at risk this week?' },
  { id: 'carrier', label: 'Rank carriers by on-time delivery' },
];

const PORTSIDE_CITATIONS: Citation[] = [
  {
    id: 'c1',
    index: 1,
    url: 'https://portside.internal/reports/lane-performance-w28',
    title: 'Lane performance — week 28',
    snippet: 'Rotterdam–Felixstowe on-time delivery fell to 71.4%, down 18.2 points week over week.',
    favicon: 'https://portside.internal/favicon.ico',
  },
  {
    id: 'c2',
    index: 2,
    url: 'https://portside.internal/incidents/2026-07-14-rtm-congestion',
    title: 'Incident: Rotterdam terminal congestion',
    snippet: 'Berth availability at RTM dropped to one of four across 14–17 July following a crane fault.',
  },
  {
    id: 'c3',
    index: 3,
    url: 'https://portside.internal/carriers/meridian-lines/sla',
    title: 'Meridian Lines — contracted SLA',
    snippet: 'Contracted transit 4 days port-to-port, with a 48-hour grace window before penalties apply.',
  },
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

function useWordStream(target: string, reduced: boolean, holdMs: number, loop: boolean) {
  const words = target.split(' ');
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setCount(0);
    setDone(false);
  }, [target]);

  useEffect(() => {
    if (reduced) return;
    if (!done && count >= words.length) {
      const t = setTimeout(() => setDone(true), 400);
      return () => clearTimeout(t);
    }
    if (done) {
      if (!loop) return;
      const t = setTimeout(() => {
        setCount(0);
        setDone(false);
      }, holdMs);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setCount((n) => n + 1), 26 + Math.random() * 22);
    return () => clearTimeout(t);
  }, [reduced, done, count, words.length, holdMs, loop]);

  const finished = reduced || done;
  return {
    text: finished ? target : words.slice(0, count).join(' '),
    finished,
    settle: () => setDone(true),
  };
}

const STREAMING_SUMMARY =
  'Rotterdam–Felixstowe slipped to **71.4% on-time** last week [1] after a crane fault cut berth availability at Rotterdam [2]. Transit ran 2.3 days over the Meridian Lines SLA [3], outside the grace window.';

function StreamingTextDemo({ variant }: { variant: 'Answer' | 'Sources' }) {
  const reduced = usePrefersReducedMotion();
  const stream = useWordStream(STREAMING_SUMMARY, reduced, 5200, true);

  return (
    <StreamingText
      text={stream.text}
      streaming={!stream.finished}
      citations={PORTSIDE_CITATIONS}
      followUps={PORTSIDE_SUGGESTED_PROMPTS.slice(0, 2)}
      variant={variant}
    />
  );
}

const render = (variant: string) => <StreamingTextDemo variant={variant as 'Answer' | 'Sources'} />;

export default function Demo() {
  return <div className="w-full">{render('Answer')}</div>;
}
