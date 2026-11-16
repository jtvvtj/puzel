'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { CodeBlock } from '@reg/spectrumui/code-block/code-block';

const SAMPLE_CODE = `export function breachSection(lanes: Lane[]) {
  if (lanes.length === 0) return null;
  const rows = lanes.map((lane) => ({
    lane: lane.code,
    overBy: lane.transitDays - lane.slaDays,
    carrier: lane.carrier,
  }));
  return {
    title: "SLA breaches",
    severity: rows.length > 2 ? "high" : "medium",
    rows,
  };
}`;

const render = (variant: string) => (
    <CodeBlock
      code={SAMPLE_CODE}
      filename="lane-report.ts"
      collapsedLines={7}
      variant={variant as 'Default' | 'Numbered'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
