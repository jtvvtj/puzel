'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { AgentPlan } from '@reg/spectrumui/agent-plan/agent-plan';

const PLAN_STEPS = [
  { id: 'p1', title: 'Pull week-28 lane performance', detail: 'query_lane_performance on RTM→FXT' },
  { id: 'p2', title: 'Cross-check incidents at Rotterdam', detail: 'search_incidents, 13–20 July' },
  {
    id: 'p3',
    title: 'Compare observed transit to the SLA',
    detail: 'compare_to_sla for Meridian Lines',
  },
  { id: 'p4', title: 'Draft the carrier notice', detail: 'Held for your approval before sending' },
];

const render = (variant: string) => (
    <AgentPlan steps={PLAN_STEPS} variant={variant as 'Default' | 'Compact'} onRun={() => {}} />
  );

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
