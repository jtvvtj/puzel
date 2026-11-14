'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useEffect, useState } from 'react';
import { TaskRows, type TaskRow } from '@reg/spectrumui/task-rows/task-rows';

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

const TASKS: TaskRow[] = [
  {
    id: 't1',
    title: 'Verified vendor records',
    detail: '12 suppliers',
    status: 'completed',
    note: 'All cold-chain certifications present; two renewals due next month.',
  },
  {
    id: 't2',
    title: 'Rebuilt lane performance index',
    detail: '4 lanes',
    status: 'completed',
    note: 'Week 28 figures now include the Rotterdam congestion window.',
  },
  { id: 't3', title: 'Drafting carrier notice', status: 'running' },
  { id: 't4', title: 'Schedule follow-up review', status: 'queued' },
];

function TaskRowsDemo({ variant }: { variant: 'Default' | 'Compact' }) {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setStep((n) => (n >= 4 ? 0 : n + 1)), 1700);
    return () => clearTimeout(t);
  }, [reduced, step]);

  const tasks = reduced
    ? TASKS
    : TASKS.map((task, index) => ({
        ...task,
        status:
          index < step
            ? ('completed' as const)
            : index === step
              ? ('running' as const)
              : ('queued' as const),
      }));

  return <TaskRows tasks={tasks} variant={variant} />;
}

const render = (variant: string) => <TaskRowsDemo variant={variant as 'Default' | 'Compact'} />;

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
