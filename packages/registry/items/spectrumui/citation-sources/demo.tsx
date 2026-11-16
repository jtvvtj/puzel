'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { CitationSources } from '@reg/spectrumui/citation-sources/citation-sources';
import { type Citation } from '@reg/spectrumui/citation-sources/types';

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

const render = (variant: string) => (
    <CitationSources
      text="Rotterdam–Felixstowe on-time delivery fell to 71.4% last week [1]. The cause was terminal congestion at Rotterdam following a crane fault at Berth 3 [2], and average transit ran 2.3 days over the contracted SLA with Meridian Lines [3]."
      citations={PORTSIDE_CITATIONS}
      variant={variant as 'Inline' | 'Footnotes'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Inline')}</div>;
}
