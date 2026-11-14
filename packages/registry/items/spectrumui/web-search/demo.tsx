'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { WebSearch, type SearchResult } from '@reg/spectrumui/web-search/web-search';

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

const SEARCH_RESULTS: SearchResult[] = [
  {
    id: 's1',
    title: 'Port of Rotterdam berth status',
    domain: 'portofrotterdam.com',
    snippet: 'Berth 3 crane maintenance completed; full availability restored as of 21 July.',
  },
  {
    id: 's2',
    title: 'North Sea congestion tracker',
    domain: 'seaintel.com',
    snippet: "Rotterdam dwell times normalising after last week's equipment fault.",
  },
  {
    id: 's3',
    title: 'Meridian Lines service updates',
    domain: 'meridianlines.com',
    snippet: 'Schedule recovery expected across North Europe strings within one week.',
  },
];

function WebSearchDemo({ variant }: { variant: 'Default' | 'Compact' }) {
  const reduced = usePrefersReducedMotion();
  const [reading, setReading] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setReading((n) => (n + 1) % (SEARCH_RESULTS.length + 1)), 1800);
    return () => clearTimeout(t);
  }, [reduced, reading]);

  const results = SEARCH_RESULTS.map((result, index) => ({
    ...result,
    state: reduced
      ? ('read' as const)
      : index < reading
        ? ('read' as const)
        : index === reading
          ? ('reading' as const)
          : ('idle' as const),
  }));

  return (
    <WebSearch
      query="rotterdam berth 3 crane status"
      results={results}
      moreCount={7}
      variant={variant}
    />
  );
}

const render = (variant: string) => <WebSearchDemo variant={variant as 'Default' | 'Compact'} />;

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
