'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { AgentSteps } from '@reg/spectrumui/agent-steps/agent-steps';
import { type ToolCall, type ToolCallStatus } from '@reg/spectrumui/agent-steps/types';

const T0 = 1_769_000_000_000;

const PORTSIDE_TOOL_CALLS: ToolCall[] = [
  {
    id: 't1',
    name: 'query_lane_performance',
    args: { lane: 'RTM→FXT', window: 'week_28', metrics: ['on_time_rate', 'avg_transit_days'] },
    result: 'on_time_rate: 0.714 (−0.182 WoW) · avg_transit_days: 6.3 (contracted 4.0)',
    status: 'success',
    startedAt: T0,
    completedAt: T0 + 1_240,
  },
  {
    id: 't2',
    name: 'search_incidents',
    args: { port: 'RTM', from: '2026-07-13', to: '2026-07-20' },
    status: 'success',
    startedAt: T0 + 1_300,
    completedAt: T0 + 2_010,
    result: '1 incident: terminal congestion, 14–17 July, crane fault at Berth 3.',
    children: [
      {
        id: 't2a',
        name: 'fetch_berth_availability',
        args: { port: 'RTM', dates: ['2026-07-14', '2026-07-17'] },
        result: '1 of 4 berths available',
        status: 'success',
        parallel: true,
        startedAt: T0 + 1_320,
        completedAt: T0 + 1_780,
      },
      {
        id: 't2b',
        name: 'fetch_weather_window',
        args: { port: 'RTM', dates: ['2026-07-14', '2026-07-17'] },
        result: 'No weather holds recorded',
        status: 'success',
        parallel: true,
        startedAt: T0 + 1_320,
        completedAt: T0 + 1_690,
      },
    ],
  },
  {
    id: 't3',
    name: 'compare_to_sla',
    args: { carrier: 'meridian-lines', observed_transit_days: 6.3 },
    result: 'Breach: 2.3 days over contracted transit, outside the 48-hour grace window.',
    status: 'success',
    startedAt: T0 + 2_100,
    completedAt: T0 + 2_640,
  },
  {
    id: 't4',
    name: 'draft_carrier_notice',
    args: { carrier: 'meridian-lines', basis: 'sla_breach_w28' },
    status: 'pending',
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

function withStatuses(calls: ToolCall[], through: number, running: boolean): ToolCall[] {
  return calls.map((call, index) => {
    const status: ToolCallStatus =
      index < through
        ? 'success'
        : index === through
          ? running
            ? 'running'
            : 'pending'
          : 'pending';
    return { ...call, status: index === 3 && index <= through ? 'pending' : status };
  });
}

function AgentStepsDemo({ variant }: { variant: 'Default' | 'Compact' }) {
  const reduced = usePrefersReducedMotion();
  const [through, setThrough] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(
      () => setThrough((n) => (n >= PORTSIDE_TOOL_CALLS.length + 1 ? 0 : n + 1)),
      through === 0 ? 900 : 1400,
    );
    return () => clearTimeout(t);
  }, [reduced, through]);

  const steps = reduced
    ? PORTSIDE_TOOL_CALLS
    : withStatuses(PORTSIDE_TOOL_CALLS, through, through < PORTSIDE_TOOL_CALLS.length);

  return <AgentSteps steps={steps} variant={variant} />;
}

const render = (variant: string) => <AgentStepsDemo variant={variant as 'Default' | 'Compact'} />;

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
