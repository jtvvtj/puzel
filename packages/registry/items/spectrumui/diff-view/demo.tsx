'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { DiffView } from '@reg/spectrumui/diff-view/diff-view';

const DIFFS = [
  {
    id: 'd1',
    path: 'reports/weekly-lanes.ts',
    additions: 4,
    deletions: 1,
    lines: [
      { type: 'context' as const, text: 'const lanes = await fetchLanes(week);' },
      { type: 'remove' as const, text: 'const flagged = [];' },
      { type: 'add' as const, text: 'const flagged = lanes.filter(' },
      { type: 'add' as const, text: '  (lane) => lane.transitDays > lane.slaDays + GRACE,' },
      { type: 'add' as const, text: ');' },
      { type: 'add' as const, text: 'report.append(breachSection(flagged));' },
    ],
  },
];

function DiffViewDemo({ variant }: { variant: 'Default' | 'Summary' }) {
  const [epoch, setEpoch] = useState(0);
  const [decidedAt, setDecidedAt] = useState<number | null>(null);

  useEffect(() => {
    if (decidedAt === null) return;
    const t = setTimeout(() => {
      setEpoch((n) => n + 1);
      setDecidedAt(null);
    }, 3000);
    return () => clearTimeout(t);
  }, [decidedAt]);

  return (
    <DiffView
      key={epoch}
      diffs={DIFFS}
      variant={variant}
      onAccept={() => setDecidedAt(Date.now())}
      onReject={() => setDecidedAt(Date.now())}
    />
  );
}

const render = (variant: string) => <DiffViewDemo variant={variant as 'Default' | 'Summary'} />;

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
