'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { InsightCards } from '@reg/spectrumui/insight-cards/insight-cards';

const INSIGHTS = [
  {
    id: 'i1',
    label: 'On-time delivery',
    value: '71.4%',
    change: -18.2,
    spark: [82, 88, 85, 90, 87, 71],
    note: 'Dip traces to the Rotterdam crane fault, not carrier performance.',
  },
  {
    id: 'i2',
    label: 'Avg transit — RTM→FXT',
    value: '6.3d',
    change: 57.5,
    spark: [40, 42, 38, 41, 44, 96],
    note: '2.3 days over the contracted SLA window.',
  },
];

const render = (variant: string) => (
    <InsightCards insights={INSIGHTS} variant={variant as 'Grid' | 'Row'} />
  );

export default function Demo() {
  return <div className="w-full">{render('Grid')}</div>;
}
